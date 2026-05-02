package dv360

import (
	"context"
	"fmt"
	"time"

	"github.com/auto-marketing-tactics/programmatic-rtb/internal/metrics"
	"github.com/rs/zerolog/log"
	"golang.org/x/oauth2"
	"golang.org/x/oauth2/google"
	dv "google.golang.org/api/displayvideo/v3"
	"google.golang.org/api/option"
)

// LineItemStatus mirrors DV360 LineItem.EntityStatus values.
type LineItemStatus string

const (
	StatusActive  LineItemStatus = "ENTITY_STATUS_ACTIVE"
	StatusPaused  LineItemStatus = "ENTITY_STATUS_PAUSED"
	StatusDraft   LineItemStatus = "ENTITY_STATUS_DRAFT"
	StatusArchived LineItemStatus = "ENTITY_STATUS_ARCHIVED"
)

// LineItem is a local representation of a DV360 line item.
type LineItem struct {
	ID             int64
	Name           string
	AdvertiserID   int64
	InsertionOrderID int64
	Status         LineItemStatus
	BudgetAmountMicros int64
	StartDate      string
	EndDate        string
}

// Client wraps the DV360 Display Video v3 service with OAuth2.
type Client struct {
	svc          *dv.Service
	advertiserID int64
}

// New creates a new DV360 client using OAuth2 refresh token credentials.
func New(ctx context.Context, clientID, clientSecret, refreshToken string, advertiserID int64) (*Client, error) {
	cfg := &oauth2.Config{
		ClientID:     clientID,
		ClientSecret: clientSecret,
		Endpoint:     google.Endpoint,
		Scopes:       []string{dv.DisplayvideoScope},
	}

	token := &oauth2.Token{
		RefreshToken: refreshToken,
		TokenType:    "Bearer",
		// Force immediate refresh on first use
		Expiry: time.Now().Add(-time.Hour),
	}

	ts := cfg.TokenSource(ctx, token)

	svc, err := dv.NewService(ctx, option.WithTokenSource(ts))
	if err != nil {
		return nil, fmt.Errorf("[DV360_CLIENT] create service: %w", err)
	}

	log.Info().Int64("advertiser_id", advertiserID).Msg("[DV360_CLIENT] client initialized")
	return &Client{svc: svc, advertiserID: advertiserID}, nil
}

// ListLineItems retrieves all line items for the configured advertiser.
func (c *Client) ListLineItems(ctx context.Context) ([]*LineItem, error) {
	start := time.Now()
	defer func() {
		metrics.DSPAPICallDuration.WithLabelValues("dv360", "list_lineitems").Observe(time.Since(start).Seconds())
	}()

	var items []*LineItem
	req := c.svc.Advertisers.LineItems.List(c.advertiserID)

	err := req.Pages(ctx, func(page *dv.ListLineItemsResponse) error {
		for _, li := range page.LineItems {
			items = append(items, fromDV360LineItem(li))
		}
		return nil
	})
	if err != nil {
		metrics.DSPAPICallsTotal.WithLabelValues("dv360", "list_lineitems", "error").Inc()
		return nil, fmt.Errorf("[DV360_CLIENT] list line items: %w", err)
	}

	metrics.DSPAPICallsTotal.WithLabelValues("dv360", "list_lineitems", "ok").Inc()
	log.Debug().Int("count", len(items)).Msg("[DV360_CLIENT] fetched line items")
	return items, nil
}

// PatchLineItemStatus updates the entity status of a DV360 line item.
func (c *Client) PatchLineItemStatus(ctx context.Context, lineItemID int64, status LineItemStatus) error {
	start := time.Now()
	defer func() {
		metrics.DSPAPICallDuration.WithLabelValues("dv360", "patch_lineitem_status").Observe(time.Since(start).Seconds())
	}()

	patch := &dv.LineItem{
		EntityStatus: string(status),
	}

	_, err := c.svc.Advertisers.LineItems.Patch(c.advertiserID, lineItemID, patch).
		UpdateMask("entityStatus").
		Context(ctx).
		Do()
	if err != nil {
		metrics.DSPAPICallsTotal.WithLabelValues("dv360", "patch_lineitem_status", "error").Inc()
		return fmt.Errorf("[DV360_CLIENT] patch line item %d status: %w", lineItemID, err)
	}

	metrics.DSPAPICallsTotal.WithLabelValues("dv360", "patch_lineitem_status", "ok").Inc()
	log.Info().Int64("line_item_id", lineItemID).Str("status", string(status)).Msg("[DV360_CLIENT] status patched")
	return nil
}

// CreateLineItem creates a new line item under an insertion order.
func (c *Client) CreateLineItem(ctx context.Context, li *LineItem) (*LineItem, error) {
	start := time.Now()
	defer func() {
		metrics.DSPAPICallDuration.WithLabelValues("dv360", "create_lineitem").Observe(time.Since(start).Seconds())
	}()

	payload := &dv.LineItem{
		DisplayName:       li.Name,
		InsertionOrderId:  li.InsertionOrderID,
		LineItemType:      "LINE_ITEM_TYPE_DISPLAY_DEFAULT",
		EntityStatus:      string(StatusDraft),
		Pacing: &dv.Pacing{
			PacingPeriod: "PACING_PERIOD_DAILY",
			PacingType:   "PACING_TYPE_EVEN",
		},
		Budget: &dv.LineItemBudget{
			BudgetAllocationType: "LINE_ITEM_BUDGET_ALLOCATION_TYPE_FIXED",
			BudgetUnit:           "BUDGET_UNIT_CURRENCY",
			MaxAmount:            li.BudgetAmountMicros,
		},
	}

	created, err := c.svc.Advertisers.LineItems.Create(c.advertiserID, payload).Context(ctx).Do()
	if err != nil {
		metrics.DSPAPICallsTotal.WithLabelValues("dv360", "create_lineitem", "error").Inc()
		return nil, fmt.Errorf("[DV360_CLIENT] create line item: %w", err)
	}

	metrics.DSPAPICallsTotal.WithLabelValues("dv360", "create_lineitem", "ok").Inc()
	metrics.LineItemsCreatedTotal.WithLabelValues("dv360").Inc()
	return fromDV360LineItem(created), nil
}

func fromDV360LineItem(li *dv.LineItem) *LineItem {
	return &LineItem{
		ID:           li.LineItemId,
		Name:         li.DisplayName,
		AdvertiserID: li.AdvertiserId,
		InsertionOrderID: li.InsertionOrderId,
		Status:       LineItemStatus(li.EntityStatus),
		BudgetAmountMicros: func() int64 {
			if li.Budget != nil {
				return li.Budget.MaxAmount
			}
			return 0
		}(),
	}
}
