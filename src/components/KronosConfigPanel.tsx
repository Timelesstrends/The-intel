import React, { useState, useEffect } from 'react';
import {
  getKronosBridgeConfig,
  saveKronosBridgeConfig,
  KronosBridgeConfig
} from '../lib/kronosService';
import { apiFetch } from '../lib/api';

export const KronosConfigPanel: React.FC = () => {
  const [config, setConfig] = useState<KronosBridgeConfig>(getKronosBridgeConfig());
  const [testing, setTesting] = useState<boolean>(false);
  const [testResult, setTestResult] = useState<{
    success: boolean;
    message: string;
    latencyMs?: number;
    device?: string;
    model?: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  useEffect(() => {
    setConfig(getKronosBridgeConfig());
  }, []);

  const handleSave = (updated: Partial<KronosBridgeConfig>) => {
    const res = saveKronosBridgeConfig(updated);
    setConfig(res);
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await apiFetch(`/api/kronos-bridge-status?endpoint=${encodeURIComponent(config.endpoint)}`);
      const data = await res.json();
      if (data.success && data.status === 'connected') {
        setTestResult({
          success: true,
          message: `Connected successfully! Device: ${data.device.toUpperCase()} • Latency: ${data.latencyMs}ms`,
          latencyMs: data.latencyMs,
          device: data.device,
          model: data.model
        });
      } else {
        setTestResult({
          success: false,
          message: data.message || `No active Python server found at ${config.endpoint}. Using built-in high-precision Quant Monte Carlo engine.`
        });
      }
    } catch (err: any) {
      setTestResult({
        success: false,
        message: `Failed to reach bridge: ${err.message}`
      });
    } finally {
      setTesting(false);
    }
  };

  const pythonScriptCommand = `python kronos_server.py`;

  const copyScriptInstructions = () => {
    navigator.clipboard.writeText(pythonScriptCommand);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 p-4 font-mono text-xs text-slate-200 space-y-4">
      {/* Title */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-400"></span>
            <span className="font-bold text-slate-100 text-sm tracking-wide">
              KRONOS FINANCIAL K-LINE FOUNDATION MODEL BRIDGE
            </span>
            <span className="px-1.5 py-0.5 bg-slate-800 text-[10px] text-slate-400 border border-slate-700">
              shiyu-coder/Kronos
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Condition candlestick trajectory distributions & Monte Carlo sweeps directly on local PyTorch GPUs or institutional fallback diffusion.
          </p>
        </div>

        {/* Enable / Disable toggle */}
        <label className="flex items-center space-x-2 cursor-pointer select-none">
          <span className="text-[11px] text-slate-400">Bridge Active:</span>
          <input
            type="checkbox"
            checked={config.isEnabled}
            onChange={(e) => handleSave({ isEnabled: e.target.checked })}
            className="w-4 h-4 rounded-none bg-slate-950 border-slate-700 text-indigo-600 focus:ring-0"
          />
        </label>
      </div>

      {/* Model Parameters Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Endpoint URL */}
        <div className="space-y-1">
          <label className="text-[10px] text-slate-400 uppercase tracking-wider block">
            Python Bridge Endpoint URL
          </label>
          <div className="flex space-x-2">
            <input
              type="text"
              value={config.endpoint}
              onChange={(e) => handleSave({ endpoint: e.target.value })}
              placeholder="http://localhost:8000"
              className="flex-1 bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
            />
            <button
              onClick={handleTestConnection}
              disabled={testing}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition-colors"
            >
              {testing ? 'Testing...' : 'Ping Test'}
            </button>
          </div>
          <span className="text-[10px] text-slate-500">
            Default: http://localhost:8000 (from running kronos_server.py)
          </span>
        </div>

        {/* Model Variant */}
        <div className="space-y-1">
          <label className="text-[10px] text-slate-400 uppercase tracking-wider block">
            Target Foundation Model Variant
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(['Kronos-mini', 'Kronos-small', 'Kronos-base'] as const).map((variant) => (
              <button
                key={variant}
                onClick={() => handleSave({ modelVariant: variant })}
                className={`py-1.5 px-2 text-center text-xs font-bold border transition-colors ${
                  config.modelVariant === variant
                    ? 'bg-indigo-950/80 border-indigo-600 text-indigo-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {variant}
              </button>
            ))}
          </div>
          <span className="text-[10px] text-slate-500">
            mini (fastest, 4-bar context) • small (balanced) • base (deep multi-regime)
          </span>
        </div>
      </div>

      {/* Ping Test Result Banner */}
      {testResult && (
        <div
          className={`p-3 border text-xs flex items-start space-x-2 ${
            testResult.success
              ? 'bg-emerald-950/30 border-emerald-800 text-emerald-300'
              : 'bg-slate-950 border-slate-800 text-amber-300'
          }`}
        >
          <span className="text-base leading-none">
            {testResult.success ? '✓' : 'ℹ'}
          </span>
          <div className="flex-1">
            <div className="font-bold">
              {testResult.success ? 'Python Neural Bridge Connected' : 'Quant Monte Carlo Active'}
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
              {testResult.message}
            </p>
          </div>
        </div>
      )}

      {/* Quick Launch Standalone Python Script Card */}
      <div className="bg-slate-950 p-3.5 border border-slate-800 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wide">
            How to run Kronos Locally on GPU / CPU
          </span>
          <button
            onClick={copyScriptInstructions}
            className="text-[10px] px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
          >
            {copiedCode ? '✓ Copied' : 'Copy Command'}
          </button>
        </div>

        <p className="text-[11px] text-slate-400 leading-relaxed">
          The standalone microservice <code className="text-indigo-300 bg-slate-900 px-1 py-0.5 border border-slate-800">kronos_server.py</code> is already installed in your workspace. Start it in any terminal to enable direct neural trajectory inference:
        </p>

        <div className="bg-black/60 p-2.5 border border-slate-800 text-[11px] text-emerald-400 font-mono select-all">
          pip install fastapi uvicorn pydantic numpy && python kronos_server.py
        </div>

        <div className="text-[10px] text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
          <span>• Auto-detects NVIDIA CUDA / Apple MPS / CPU</span>
          <span>• Zero-latency client/server Monte Carlo diffusion fallback</span>
          <span>• REST endpoints: /predict, /audit-risk, /health</span>
        </div>
      </div>
    </div>
  );
};
