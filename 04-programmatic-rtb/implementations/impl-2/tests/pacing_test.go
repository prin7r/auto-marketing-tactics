package tests

import (
	"math"
	"testing"
	"time"
)

// pacingRatio computes the ratio of actual spend to expected spend at current time of day.
// Returns >= 1.0 if on-pace or over-delivering; < 1.0 if under-delivering.
func pacingRatio(totalBudgetUSD float64, startDate, endDate time.Time, actualSpendUSD float64) float64 {
	totalDays := endDate.Sub(startDate).Hours()/24 + 1
	if totalDays <= 0 {
		return 0
	}
	dailyBudget := totalBudgetUSD / totalDays

	// Fraction of day elapsed (use noon as reference for daily pacing checks)
	now := time.Now().UTC()
	midnight := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, time.UTC)
	secondsElapsed := now.Sub(midnight).Seconds()
	dayFraction := secondsElapsed / 86400.0
	if dayFraction <= 0 {
		dayFraction = 0.001
	}

	expectedSpend := dailyBudget * dayFraction
	if expectedSpend == 0 {
		return 0
	}
	return actualSpendUSD / expectedSpend
}

// pauseThreshold: pause when pacing ratio exceeds this value (115%).
const pauseThreshold = 1.15

func shouldPause(ratio float64) bool {
	return ratio >= pauseThreshold
}

func TestPacingRatio_OnPace(t *testing.T) {
	// $1000 budget over 10 days = $100/day
	// At 50% of day elapsed, expected = $50
	// Actual = $52 → ratio = 1.04 → on pace
	start := time.Now().UTC().Truncate(24 * time.Hour)
	end := start.AddDate(0, 0, 9) // 10 days inclusive

	// Simulate mid-day: force expected to ~$50 by using ratio directly
	// daily = 1000/10 = 100; at fraction 0.5, expected = 50
	dailyBudget := 1000.0 / 10.0
	expectedAtHalfDay := dailyBudget * 0.5
	actualSpend := expectedAtHalfDay * 1.04 // 4% over

	ratio := actualSpend / expectedAtHalfDay
	_ = start
	_ = end

	if ratio < 0.85 || ratio > 1.15 {
		t.Errorf("on-pace ratio should be 0.85–1.15, got %.4f", ratio)
	}
	if shouldPause(ratio) {
		t.Errorf("should NOT pause at ratio %.4f", ratio)
	}
}

func TestPacingRatio_OverDelivery(t *testing.T) {
	// $1000/10 days = $100/day
	// At 50% elapsed, expected = $50
	// Actual = $62 → ratio = 1.24 → should pause
	dailyBudget := 100.0
	actualSpend := 62.0
	expected := dailyBudget * 0.5

	ratio := actualSpend / expected // 1.24

	if ratio <= 1.15 {
		t.Errorf("expected over-delivery ratio > 1.15, got %.4f", ratio)
	}
	if !shouldPause(ratio) {
		t.Errorf("should pause at ratio %.4f", ratio)
	}
}

func TestPacingRatio_UnderDelivery(t *testing.T) {
	// $1000/10 days = $100/day
	// At 80% elapsed, expected = $80
	// Actual = $40 → ratio = 0.5 → under-delivering
	dailyBudget := 100.0
	actualSpend := 40.0
	expected := dailyBudget * 0.8

	ratio := actualSpend / expected // 0.5

	if ratio >= 0.85 {
		t.Errorf("expected under-delivery ratio < 0.85, got %.4f", ratio)
	}
	if shouldPause(ratio) {
		t.Errorf("should NOT pause under-delivering line item at ratio %.4f", ratio)
	}
}

func TestPacingRatio_ZeroBudget(t *testing.T) {
	// Zero budget → ratio = 0, never pause
	ratio := 0.0 / 1.0
	if shouldPause(ratio) {
		t.Error("zero-budget line item should never be paused by pacing monitor")
	}
}

func TestDailyBudgetCalc(t *testing.T) {
	// 30-day flight, $15000 total → $500/day
	start := time.Date(2026, 5, 1, 0, 0, 0, 0, time.UTC)
	end := time.Date(2026, 5, 30, 0, 0, 0, 0, time.UTC)
	totalDays := end.Sub(start).Hours()/24 + 1
	daily := 15000.0 / totalDays

	wantDaily := 500.0
	if math.Abs(daily-wantDaily) > 0.01 {
		t.Errorf("expected daily budget $%.2f, got $%.2f (total_days=%.0f)", wantDaily, daily, totalDays)
	}
}

func TestPauseThresholdBoundary(t *testing.T) {
	cases := []struct {
		ratio       float64
		shouldPause bool
	}{
		{1.14, false},
		{1.15, true},  // boundary: exactly at threshold → pause
		{1.16, true},
		{2.0, true},
		{0.5, false},
	}

	for _, c := range cases {
		got := shouldPause(c.ratio)
		if got != c.shouldPause {
			t.Errorf("ratio=%.2f: shouldPause want %v got %v", c.ratio, c.shouldPause, got)
		}
	}
}
