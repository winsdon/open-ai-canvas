import assert from "node:assert/strict";
import test from "node:test";

import { normalizeModelCapabilityConfig, defaultModelCapabilityConfig } from "../src/lib/model-capabilities.ts";
import { defaultPresetVoices, formatPresetVoices, normalizePresetVoices, selectedPresetVoices, togglePresetVoice } from "../src/lib/video-preset-voices.ts";

test("只有 xAI grok-imagine-video-1.5 给出建议音色", () => {
    assert.deepEqual(defaultPresetVoices("xai-video", "grok-imagine-video-1.5"), { values: ["eve", "ara", "leo", "rex", "sal"], max: 3 });
    assert.equal(defaultPresetVoices("xai-video", "grok-imagine-video"), undefined);
    assert.equal(defaultPresetVoices("kling-v4-official", "grok-imagine-video-1.5"), undefined);
});

test("规范化与后端一致：去空白、转小写、去重并收敛 max", () => {
    assert.deepEqual(normalizePresetVoices({ values: [" Eve ", "leo", "EVE", ""], max: 5 }), { values: ["eve", "leo"], max: 2 });
    assert.deepEqual(normalizePresetVoices({ values: ["eve", "leo", "ara", "rex"], max: 0 }), { values: ["eve", "leo", "ara", "rex"], max: 3 });
    assert.equal(normalizePresetVoices({ values: [" "], max: 3 }), undefined);
    assert.equal(normalizePresetVoices(undefined), undefined);
});

test("能力配置规范化保留预设音色", () => {
    const config = defaultModelCapabilityConfig("xai-video", "grok-imagine-video-1.5");
    const normalized = normalizeModelCapabilityConfig({ ...config, video: { ...config.video!, presetVoices: { values: ["Leo", "eve"], max: 2 } } });
    assert.deepEqual(normalized.video?.presetVoices, { values: ["leo", "eve"], max: 2 });
});

test("只提交模型声明过的音色，保持选择顺序并按 max 截断", () => {
    const video = { presetVoices: { values: ["eve", "leo", "ara"], max: 2 } };
    assert.deepEqual(selectedPresetVoices("leo, unknown,EVE,ara", video), ["leo", "eve"]);
    assert.deepEqual(selectedPresetVoices("eve", {}), []);
    assert.deepEqual(selectedPresetVoices(undefined, video), []);
});

test("切换音色：取消已选、追加到末尾、满额时不再追加", () => {
    assert.deepEqual(togglePresetVoice(["eve", "leo"], "eve", 3), ["leo"]);
    assert.deepEqual(togglePresetVoice(["eve"], "leo", 3), ["eve", "leo"]);
    assert.deepEqual(togglePresetVoice(["eve", "leo", "ara"], "rex", 3), ["eve", "leo", "ara"]);
    assert.equal(formatPresetVoices(["leo", "eve"]), "leo,eve");
});
