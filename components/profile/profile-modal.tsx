"use client";

import * as React from "react";
import Link from "next/link";
import { Avatar, AVATARS } from "@/components/ui/avatars";
import { Button } from "@/components/ui/button";
import type { ProfileData } from "@/hooks/use-profile";
import { avatarFileProblem, squareAvatarJpeg } from "@/lib/avatar-image";

interface ProfileModalProps {
  open: boolean;
  profile: ProfileData | null;
  onClose: () => void;
  onSave: (avatarId: number) => Promise<{ ok: true } | { ok: false; error: string }>;
  /** Saves a photo picked from the gallery. */
  onUpload: (photo: Blob) => Promise<{ ok: true } | { ok: false; error: string }>;
  /** Drops the photo and goes back to the crest. */
  onRemovePhoto: () => Promise<{ ok: true } | { ok: false; error: string }>;
}

/** Profile dialog: name, email, a photo from the gallery, or one of the 12 crests. */
export function ProfileModal({ open, profile, onClose, onSave, onUpload, onRemovePhoto }: ProfileModalProps) {
  const ref = React.useRef<HTMLDialogElement>(null);

  React.useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="profile-modal-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="m-auto w-full max-w-md rounded-card border border-steel-700 bg-navy-900 p-0 text-steel-100 shadow-panel backdrop:bg-navy-950/80"
    >
      {open ? <ProfileModalBody profile={profile} onClose={onClose} onSave={onSave} onUpload={onUpload} onRemovePhoto={onRemovePhoto} /> : null}
    </dialog>
  );
}

function ProfileModalBody({
  profile,
  onClose,
  onSave,
  onUpload,
  onRemovePhoto,
}: Pick<ProfileModalProps, "profile" | "onClose" | "onSave" | "onUpload" | "onRemovePhoto">) {
  const [selected, setSelected] = React.useState<number | null>(profile?.avatarId ?? null);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [busyPhoto, setBusyPhoto] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const hasPhoto = Boolean(profile?.avatarUrl);

  // Picking a crest replaces a photo, so saving is allowed when the crest differs or a photo is being replaced.
  const changed = selected !== null && (selected !== (profile?.avatarId ?? null) || hasPhoto);

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return;
    const problem = avatarFileProblem(file);
    if (problem) {
      setError(problem);
      return;
    }
    setBusyPhoto(true);
    setError(null);
    try {
      const result = await onUpload(await squareAvatarJpeg(file));
      if (result.ok) onClose();
      else setError(result.error);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The picture could not be prepared.");
    } finally {
      setBusyPhoto(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const dropPhoto = async () => {
    setBusyPhoto(true);
    setError(null);
    const result = await onRemovePhoto();
    setBusyPhoto(false);
    if (!result.ok) setError(result.error);
  };

  const save = async () => {
    if (selected === null) return;
    setSaving(true);
    setError(null);
    const result = await onSave(selected);
    setSaving(false);
    if (result.ok) onClose();
    else setError(result.error);
  };

  return (
    <div className="space-y-5 p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar size="lg" avatarId={selected} imageUrl={profile?.avatarUrl} name={profile?.fullName} email={profile?.email} />
          <div className="min-w-0">
            <h2 id="profile-modal-title" className="truncate text-lg font-bold text-white">
              {profile?.fullName || "Your profile"}
            </h2>
            <p className="truncate text-xs text-steel-300">{profile?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close profile"
          className="rounded-control px-2 py-1 text-sm text-steel-300 hover:text-white focus-visible:outline-2 focus-visible:outline-gold-400"
        >
          Close
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label="Choose a picture from your gallery" onChange={(e) => void pickPhoto(e.target.files?.[0])} />
        <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()} loading={busyPhoto} disabled={busyPhoto}>
          Upload from gallery
        </Button>
        {hasPhoto ? (
          <Button variant="ghost" size="sm" onClick={() => void dropPhoto()} disabled={busyPhoto}>
            Remove photo
          </Button>
        ) : null}
      </div>

      <fieldset className="space-y-3">
        <legend className="text-xs font-semibold uppercase tracking-wider text-steel-300">Or choose a crest</legend>
        <div className="grid grid-cols-4 gap-3">
          {AVATARS.map((a) => (
            <label key={a.id} className="relative flex cursor-pointer flex-col items-center gap-1">
              <input
                type="radio"
                name="avatar"
                value={a.id}
                checked={selected === a.id}
                onChange={() => setSelected(a.id)}
                className="peer sr-only"
              />
              <Avatar
                avatarId={a.id}
                size="md"
                className="peer-checked:ring-2 peer-checked:ring-gold-400 peer-checked:ring-offset-2 peer-checked:ring-offset-navy-900 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gold-400 hover:brightness-125"
              />
              <span className="text-center text-[11px] leading-tight text-steel-300">{a.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {error ? (
        <p role="alert" className="text-xs text-danger-400">
          {error}
        </p>
      ) : null}

      <div className="flex items-center justify-between gap-3">
        <Link href="/profile" onClick={onClose} className="text-xs text-steel-300 hover:text-gold-300 hover:underline">
          Edit full profile
        </Link>
        <Button variant="gold" size="sm" onClick={save} disabled={!changed || saving}>
          {saving ? "Saving..." : "Save crest"}
        </Button>
      </div>
    </div>
  );
}
