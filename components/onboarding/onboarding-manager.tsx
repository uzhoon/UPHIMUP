"use client";

import { useEffect, useState } from "react";
import { getUserProfile, getLatestUserState } from "@/server/actions/onboarding";
import { OnboardingWizard } from "./onboarding-wizard";
import { CheckinDialog } from "./checkin-dialog";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function OnboardingManager() {
  const [showWizard, setShowWizard] = useState(false);
  const [showCheckin, setShowCheckin] = useState(false);
  const [prevMood, setPrevMood] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  const checkStatus = async () => {
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setLoading(false);
        return;
      }

      // 1. Check Profile
      const profile = await getUserProfile();
      if (!profile) {
        setShowWizard(true);
        setLoading(false);
        return;
      }

      // 2. Check State (24h rule is handled in getLatestUserState by returning isValid)
      const state = await getLatestUserState();
      
      // If no state or expired (isValid == false), show checkin
      if (!state || !state.isValid) {
        setPrevMood(state?.moodState || undefined);
        setShowCheckin(true);
      }

    } catch (err) {
      console.error("Onboarding check failed:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkStatus();
  }, []);

  const handleWizardComplete = () => {
    setShowWizard(false);
    // After wizard, check if we need checkin (usually yes, first time state)
    // Or maybe wizard flow implies initial state? PRD doesn't strictly say. 
    // Let's just re-run checkStatus or show Checkin immediately?
    // User might be tired after onboarding. Let's just let them start. 
    // Or simpler: checkStatus();
    // But checkStatus takes time. Let's just set Checkin true if we want to capture mood immediately.
    // "Start" button in Wizard implies entering app.
    // Let's show Checkin because we need mood for the chat context.
    setShowCheckin(true);
  };

  const handleCheckinComplete = () => {
    setShowCheckin(false);
    // Maybe force reload or just let them proceed?
    // If we rely on cookies/local state for other things?
    // The chat engine reads from DB, so it's fine.
  };

  if (loading) return null;

  return (
    <>
      {showWizard && <OnboardingWizard onComplete={handleWizardComplete} />}
      {showCheckin && !showWizard && (
        <CheckinDialog 
          previousMood={prevMood} 
          onComplete={handleCheckinComplete} 
        />
      )}
    </>
  );
}
