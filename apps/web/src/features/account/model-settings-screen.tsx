"use client";

import { useEffect, useState } from "react";

import { Button, Field, GlassCard, Input } from "@/components/ui";
import { api } from "@/lib/api/client";
import type { ModelConfig, ModelConfigTestResult } from "@/lib/api/contracts";

export function ModelSettingsScreen() {
  const [config, setConfig] = useState<ModelConfig>();
  const [apiKey, setApiKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState<string>();
  const [testResult, setTestResult] = useState<ModelConfigTestResult>();

  useEffect(() => {
    let disposed = false;
    api.account.modelConfig()
      .then((data) => {
        if (!disposed) setConfig(data);
      })
      .catch((error) => {
        if (!disposed) setMessage(error instanceof Error ? error.message : "模型配置加载失败。");
      });
    return () => {
      disposed = true;
    };
  }, []);

  function selectProvider(providerId: string) {
    if (!config) return;
    const provider = config.providers.find((option) => option.id === providerId);
    if (!provider) return;
    setConfig({ ...config, provider: provider.id, model: provider.defaultModel, baseUrl: provider.defaultBaseUrl });
    setApiKey("");
  }

  async function saveConfig() {
    if (!config) return;
    setBusy(true);
    setMessage(undefined);
    try {
      const saved = await api.account.updateModelConfig({
        provider: config.provider,
        model: config.model,
        baseUrl: config.baseUrl,
        apiKey: apiKey || undefined,
      });
      setConfig(saved);
      setApiKey("");
      setMessage("该模型配置已启用，用于项目中的 Agent 调用。");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "模型配置保存失败。");
    } finally {
      setBusy(false);
    }
  }

  async function testConfig() {
    setTesting(true);
    setMessage(undefined);
    try {
      const result = await api.account.testModelConfig();
      setTestResult(result);
      setMessage(result.message);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "模型配置测试失败。");
    } finally {
      setTesting(false);
    }
  }

  return (
    <section className="screen account-screen">
      <header className="screen-header">
        <div>
          <p className="tiny">账户设置</p>
          <h1>模型配置</h1>
          <p className="muted">为全部项目和 Agent 任务配置统一的模型服务。</p>
        </div>
      </header>
      <GlassCard strong className="model-config-card">
        {!config && !message ? <p className="tiny">正在读取模型服务配置...</p> : null}
        {config ? (
          <div className="account-form">
            <div>
              <p className="section-title">服务商</p>
              <div className="provider-grid">
                {config.providers.map((provider) => (
                  <button className={`provider-choice ${config.provider === provider.id ? "active" : ""}`} key={provider.id} type="button" onClick={() => selectProvider(provider.id)}>
                    {provider.name}
                  </button>
                ))}
              </div>
            </div>
            <div className="account-fields-two">
              <Field label="模型名称">
                <Input value={config.model} onChange={(event) => setConfig({ ...config, model: event.target.value })} placeholder="model id" />
              </Field>
              <Field label="API Base URL">
                <Input value={config.baseUrl ?? ""} onChange={(event) => setConfig({ ...config, baseUrl: event.target.value })} placeholder="自定义服务时填写" />
              </Field>
            </div>
            <Field label={`API Key${config.apiKeyPreview ? `（已保存 ${config.apiKeyPreview}）` : ""}`}>
              <Input type="password" value={apiKey} onChange={(event) => setApiKey(event.target.value)} placeholder={config.hasApiKey ? "留空以保留已有密钥" : "输入服务商密钥"} />
            </Field>
            <p className="tiny account-help">密钥仅提交至服务端加密保存；该默认配置将用于需求分析、页面生成与迭代任务。</p>
            <div className="action-row">
              <Button type="button" disabled={busy} onClick={() => void saveConfig()}>{busy ? "保存中..." : "保存并设为默认"}</Button>
              <Button variant="secondary" type="button" disabled={testing} onClick={() => void testConfig()}>{testing ? "测试中..." : "测试已保存配置"}</Button>
              {message ? <p className="account-message">{message}</p> : null}
            </div>
            {testResult ? (
              <div className="model-test-result">
                <span>服务商：{testResult.provider}</span>
                <span>模型：{testResult.model}</span>
                <span>耗时：{testResult.latencyMs} ms</span>
                <span>{testResult.fallbackUsed ? "本地 fallback" : "已保存密钥"}</span>
              </div>
            ) : null}
          </div>
        ) : message ? <p className="error-text">{message}</p> : null}
      </GlassCard>
    </section>
  );
}
