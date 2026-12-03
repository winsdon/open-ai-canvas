import { describe, expect, test } from "bun:test";

import { buildNodeConfig, videoConfigPatch } from "../src/components/canvas/canvas-node-prompt-config";
import { applyNodeConfigPatch } from "../src/lib/canvas/canvas-project-domain";
import { buildGenerationConfig } from "../src/lib/canvas/canvas-project-generation";
import { defaultModelCapabilityConfig } from "../src/lib/model-capabilities";
import { prepareBackendGenerationTask } from "../src/services/api/generation-task";
import { createModelChannel, defaultConfig, encodeChannelModel } from "../src/stores/use-config-store";
import { CanvasNodeType, type CanvasNodeData } from "../src/types/canvas";

function xaiVideoConfig(withVoices: boolean) {
    const model = "grok-imagine-video-1.5";
    const capabilityConfig = defaultModelCapabilityConfig("xai-video", model);
    const video = withVoices ? { ...capabilityConfig.video!, presetVoices: { values: ["eve", "ara", "leo", "rex"], max: 3 } } : capabilityConfig.video!;
    const channel = createModelChannel({
        id: "xai",
        name: "xAI",
        baseUrl: "https://api.x.ai/v1",
        apiKey: "test-key",
        interfaceType: "xai-video",
        models: [model],
        modelCosts: [{ model, capability: "video", protocol: "xai-video", capabilityConfig: { ...capabilityConfig, video }, billingMode: "per_second", unitPriceMicrocredits: 1 }],
    });
    const selected = encodeChannelModel(channel.id, model);
    return { ...defaultConfig, channels: [channel], model: selected, videoModel: selected, baseUrl: channel.baseUrl, interfaceType: channel.interfaceType };
}

const node: CanvasNodeData = { id: "video-1", type: CanvasNodeType.Video, title: "视频", position: { x: 0, y: 0 }, width: 320, height: 180 };
const requirements = { capability: "video" } as const;

async function taskMetadata(config: ReturnType<typeof xaiVideoConfig>, voices: string) {
    const edited = applyNodeConfigPatch(node, videoConfigPatch("videoPresetVoices", voices));
    expect(edited.metadata?.presetVoices).toBe(voices);
    expect(buildNodeConfig(config, edited, "video", requirements).videoPresetVoices).toBe(voices);
    const task = await prepareBackendGenerationTask({ mode: "video", prompt: "<AUDIO_0> says hi", config: buildGenerationConfig(config, edited, "video", requirements) });
    return (task.input as { metadata?: { providerOptions?: Record<string, Record<string, unknown>> } }).metadata;
}

describe("画布视频节点预设音色", () => {
    test("按选择顺序写入 providerOptions.xai-video.voices，并丢弃未声明的音色", async () => {
        const metadata = await taskMetadata(xaiVideoConfig(true), "leo,eve,unknown");
        expect(metadata?.providerOptions?.["xai-video"]?.voices).toEqual(["leo", "eve"]);
    });

    test("模型未开启预设音色时不发送 voices", async () => {
        const metadata = await taskMetadata(xaiVideoConfig(false), "eve");
        expect(metadata?.providerOptions?.["xai-video"]?.voices).toBeUndefined();
    });
});
