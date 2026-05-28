"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Camera, Github, Globe, MapPin } from "lucide-react";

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
  const fileInputRef = useRef<HTMLInputElement>(null);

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
        avatarUrl: profile.avatarUrl,
        githubUrl: profile.githubUrl,
        websiteUrl: profile.websiteUrl,
        location: profile.location,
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

  function handleAvatarUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !profile) return;
    const reader = new FileReader();
    reader.onload = () => {
      setProfile({ ...profile, avatarUrl: reader.result as string });
    };
    reader.readAsDataURL(file);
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
            <div className="profile-avatar-section">
              <div className="profile-avatar-wrapper" onClick={() => fileInputRef.current?.click()}>
                {profile.avatarUrl ? (
                  <Image className="profile-avatar-img" src={profile.avatarUrl} alt="头像" fill unoptimized />
                ) : (
                  <span className="profile-avatar-placeholder">{profile.user.displayName.slice(0, 1).toUpperCase()}</span>
                )}
                <span className="profile-avatar-overlay">
                  <Camera size={18} />
                </span>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: "none" }}
                onChange={handleAvatarUpload}
              />
              <div className="profile-avatar-hint">
                <strong>点击上传头像</strong>
                <span className="tiny">支持 JPG、PNG，建议 256×256</span>
              </div>
            </div>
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
            <div className="account-fields-two">
              <Field label="所在地">
                <Input value={profile.location} onChange={(event) => setProfile({ ...profile, location: event.target.value })} placeholder="例如：上海" icon={<MapPin size={15} />} />
              </Field>
              <Field label="电子邮箱">
                <Input value={profile.user.email} disabled />
              </Field>
            </div>
            <div className="account-fields-two">
              <Field label="GitHub">
                <Input value={profile.githubUrl} onChange={(event) => setProfile({ ...profile, githubUrl: event.target.value })} placeholder="https://github.com/你的用户名" icon={<Github size={15} />} />
              </Field>
              <Field label="个人网站">
                <Input value={profile.websiteUrl} onChange={(event) => setProfile({ ...profile, websiteUrl: event.target.value })} placeholder="https://你的个人网站" icon={<Globe size={15} />} />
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
