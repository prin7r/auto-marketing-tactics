package tests

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	dv360 "google.golang.org/api/displayvideo/v3"
	"google.golang.org/api/option"
)

// TestDV360ListLineItems verifies that the DV360 service correctly pages through
// line item responses from the API.
func TestDV360ListLineItems(t *testing.T) {
	// Mock DV360 API server
	mockServer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/v3/advertisers/123456/lineItems" {
			http.NotFound(w, r)
			return
		}
		resp := &dv360.ListLineItemsResponse{
			LineItems: []*dv360.LineItem{
				{
					LineItemId:  1001,
					DisplayName: "Q2-Brand-Global",
					EntityStatus: "ENTITY_STATUS_ACTIVE",
					Budget: &dv360.LineItemBudget{
						MaxAmount: 5_000_000_000, // $5000 in micros
					},
				},
				{
					LineItemId:  1002,
					DisplayName: "Q2-Retargeting-RU",
					EntityStatus: "ENTITY_STATUS_PAUSED",
					Budget: &dv360.LineItemBudget{
						MaxAmount: 2_000_000_000,
					},
				},
			},
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(resp)
	}))
	defer mockServer.Close()

	ctx := context.Background()

	// Build DV360 service pointed at mock
	svc, err := dv360.NewService(ctx,
		option.WithEndpoint(mockServer.URL+"/"),
		option.WithoutAuthentication(),
	)
	if err != nil {
		t.Fatalf("create mock DV360 service: %v", err)
	}

	var collected []*dv360.LineItem
	req := svc.Advertisers.LineItems.List(123456)
	err = req.Pages(ctx, func(page *dv360.ListLineItemsResponse) error {
		collected = append(collected, page.LineItems...)
		return nil
	})
	if err != nil {
		t.Fatalf("list line items: %v", err)
	}

	if len(collected) != 2 {
		t.Errorf("expected 2 line items, got %d", len(collected))
	}
	if collected[0].DisplayName != "Q2-Brand-Global" {
		t.Errorf("unexpected line item name: %s", collected[0].DisplayName)
	}
	if collected[1].EntityStatus != "ENTITY_STATUS_PAUSED" {
		t.Errorf("expected paused status, got %s", collected[1].EntityStatus)
	}

	// Verify budget parsing: $5000 = 5_000_000_000 micros
	wantMicros := int64(5_000_000_000)
	if collected[0].Budget.MaxAmount != wantMicros {
		t.Errorf("budget micros: want %d got %d", wantMicros, collected[0].Budget.MaxAmount)
	}
}

// TestDV360PatchStatus verifies that PATCH request sends correct update mask and status.
func TestDV360PatchStatus(t *testing.T) {
	var gotBody map[string]interface{}
	var gotUpdateMask string

	mockServer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPatch {
			t.Errorf("expected PATCH, got %s", r.Method)
		}
		gotUpdateMask = r.URL.Query().Get("updateMask")
		json.NewDecoder(r.Body).Decode(&gotBody)

		resp := &dv360.LineItem{
			LineItemId:   1001,
			EntityStatus: "ENTITY_STATUS_PAUSED",
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(resp)
	}))
	defer mockServer.Close()

	ctx := context.Background()
	svc, err := dv360.NewService(ctx,
		option.WithEndpoint(mockServer.URL+"/"),
		option.WithoutAuthentication(),
	)
	if err != nil {
		t.Fatalf("create mock service: %v", err)
	}

	_, err = svc.Advertisers.LineItems.Patch(123456, 1001, &dv360.LineItem{
		EntityStatus: "ENTITY_STATUS_PAUSED",
	}).UpdateMask("entityStatus").Context(ctx).Do()
	if err != nil {
		t.Fatalf("patch: %v", err)
	}

	if gotUpdateMask != "entityStatus" {
		t.Errorf("updateMask: want entityStatus, got %s", gotUpdateMask)
	}
	if gotBody["entityStatus"] != "ENTITY_STATUS_PAUSED" {
		t.Errorf("entityStatus in body: %v", gotBody["entityStatus"])
	}
}
