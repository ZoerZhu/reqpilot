"use client";

import { useEffect, useState } from "react";

import { Button, Field, GlassCard, Input, Textarea } from "@/components/ui";
import { api } from "@/lib/api/client";
import type { Profile } from "@/lib/api/contracts";
import { useSessionStore } from "@/lib/stores/session";

export function ProfileSettingsScreen() {
  const session = useSessionStore((state) => state.session);
  const signIn = useSessionStore((state) => state.signIn);
  const [profile, setProfile] = useState<Profile>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string>();

  useEffect(() => {
    let disposed = false;
    api.account.profile()
      .then((data) => {
        if (!disposed) setProfile(data);
      })
      .catch((error) => {
        if (!disposed) setMessage(error instanceof Error ? error.message : "个人信息加载失败。");
      });
    return () => {
      disposed = true;
    };
  }, []);

  async function saveProfile() {
    if (!profile) return;
    setBusy(true);
    setMessage(undefined);
    try {
      const saved = await api.account.updateProfile({
        displayName: profile.user.displayName,
        headline: profile.headline,
        organization: profile.organization,
        bio: profile.bio,
      });
      setProfile(saved);
      if (session) signIn({ ...session, user: saved.user });
      setMessage("个人信息已保存。");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "个人信息保存失败。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="screen account-screen">
      <header className="screen-header">
        <div>
          <p className="tiny">账户设置</p>
          <h1>个人账户</h1>
          <p className="muted">维护工作空间中显示的身份信息和产品方向简介。</p>
        </div>
      </header>
      <GlassCard strong className="account-form-card">
        {!profile && !message ? <p className="tiny">正在读取个人信息...</p> : null}
        {profile ? (
          <div className="account-form">
            <Field label="显示名称">
              <Input value={profile.user.displayName} onChange={(event) => setProfile({ ...profile, user: { ...profile.user, displayName: event.target.value } })} />
            </Field>
            <div className="account-fields-two">
              <Field label="身份标签">
                <Input value={profile.headline} onChange={(event) => setProfile({ ...profile, headline: event.target.value })} placeholder="例如：产品设计者" />
              </Field>
              <Field label="组织">
                <Input value={profile.organization} onChange={(event) => setProfile({ ...profile, organization: event.target.value })} placeholder="个人 / 学校 / 团队" />
              </Field>
            </div>
            <Field label="简介">
              <Textarea value={profile.bio} onChange={(event) => setProfile({ ...profile, bio: event.target.value })} placeholder="说明你的工作方向或偏好" />
            </Field>
            <div className="action-row">
              <Button type="button" disabled={busy} onClick={() => void saveProfile()}>{busy ? "保存中..." : "保存个人信息"}</Button>
              {message ? <p className="account-message">{message}</p> : null}
            </div>
          </div>
        ) : message ? <p className="error-text">{message}</p> : null}
      </GlassCard>
    </section>
  );
}
