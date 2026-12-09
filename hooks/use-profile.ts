"use client";

import * as React from "react";
import { supabase } from "@/lib/supabaseClient";

export interface ProfileData {
  id: string;
  email: string;
  fullName: string;
  avatarId: number | null;
  /** Public link of an uploaded photo, or null when a crest is used. */
  avatarUrl: string | null;
}

type SaveResult = { ok: true } | { ok: false; error: string };

/** Loads the signed-in person's profile and lets them change their avatar. */
export function useProfile() {
  const [profile, setProfile] = React.useState<ProfileData | null>(null);

  React.useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(async ({ data }) => {
      const user = data.user;
      if (!user || !active) return;
      const { data: row } = await supabase
        .from("profiles")
        .select("email, full_name, avatar_id, avatar_url")
        .eq("id", user.id)
        .maybeSingle();
      if (!active) return;
      setProfile({
        id: user.id,
        email: row?.email || user.email || "",
        fullName: row?.full_name || (user.user_metadata?.full_name as string | undefined) || "",
        avatarId: typeof row?.avatar_id === "number" ? row.avatar_id : null,
        avatarUrl: typeof row?.avatar_url === "string" && row.avatar_url ? row.avatar_url : null,
      });
    });
    return () => {
      active = false;
    };
  }, []);

  const saveAvatar = React.useCallback(
    async (avatarId: number): Promise<SaveResult> => {
      if (!profile) return { ok: false, error: "You are not signed in." };
      const { data, error } = await supabase
        .from("profiles")
        .update({ avatar_id: avatarId, avatar_url: null })
        .eq("id", profile.id)
        .select("avatar_id");
      if (error) return { ok: false, error: error.message };
      if (!data || data.length === 0) return { ok: false, error: "Your profile row was not found." };
      setProfile((prev) => (prev ? { ...prev, avatarId, avatarUrl: null } : prev));
      return { ok: true };
    },
    [profile],
  );

  /** Saves a photo from the gallery (already cut square and shrunk by the caller). */
  const uploadPhoto = React.useCallback(
    async (file: Blob): Promise<SaveResult> => {
      if (!profile) return { ok: false, error: "You are not signed in." };
      const path = `${profile.id}/photo-${Date.now()}.jpg`;
      const stored = await supabase.storage.from("avatars").upload(path, file, { contentType: "image/jpeg", upsert: false });
      if (stored.error) return { ok: false, error: stored.error.message };
      const url = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
      const { data, error } = await supabase.from("profiles").update({ avatar_url: url }).eq("id", profile.id).select("avatar_url");
      if (error || !data || data.length === 0) {
        await supabase.storage.from("avatars").remove([path]);
        return { ok: false, error: error?.message ?? "Your profile row was not found." };
      }
      // Old photos are no longer needed. Failing to remove one is harmless.
      const old = await supabase.storage.from("avatars").list(profile.id);
      const stale = (old.data ?? []).map((f) => `${profile.id}/${f.name}`).filter((name) => name !== path);
      if (stale.length > 0) await supabase.storage.from("avatars").remove(stale);
      setProfile((prev) => (prev ? { ...prev, avatarUrl: url } : prev));
      return { ok: true };
    },
    [profile],
  );

  /** Goes back to the chosen crest (or initials). */
  const removePhoto = React.useCallback(async (): Promise<SaveResult> => {
    if (!profile) return { ok: false, error: "You are not signed in." };
    const { error } = await supabase.from("profiles").update({ avatar_url: null }).eq("id", profile.id);
    if (error) return { ok: false, error: error.message };
    const old = await supabase.storage.from("avatars").list(profile.id);
    const names = (old.data ?? []).map((f) => `${profile.id}/${f.name}`);
    if (names.length > 0) await supabase.storage.from("avatars").remove(names);
    setProfile((prev) => (prev ? { ...prev, avatarUrl: null } : prev));
    return { ok: true };
  }, [profile]);

  return { profile, saveAvatar, uploadPhoto, removePhoto };
}
