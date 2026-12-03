import type { ModelProtocol } from "@/lib/model-protocols";
import type { VideoCapabilityConfig, VideoPresetVoicesConfig } from "@/lib/model-capabilities";

/** 单次请求可携带的预设音色上限（xAI reference_audios 最多 3 个），与后端 MaxVideoPresetVoices 一致。 */
export const MAX_PRESET_VOICES = 3;

// xAI 文档列出的内置音色；中转站不一定开放 /v1/tts/voices，管理员可在后台增删。
const XAI_SUGGESTED_VOICES = ["eve", "ara", "leo", "rex", "sal"];

/** 只有已确认支持预设音色的协议和型号才给出建议值，其他模型不显示音色配置。 */
export function defaultPresetVoices(protocol?: ModelProtocol, model = ""): VideoPresetVoicesConfig | undefined {
    if (protocol === "xai-video" && model.trim() === "grok-imagine-video-1.5") return { values: [...XAI_SUGGESTED_VOICES], max: MAX_PRESET_VOICES };
    return undefined;
}

/** 去空白、转小写、去重，max 收敛到 1–3 且不超过音色个数；与后端 normalizeVideoPresetVoices 规则一致。 */
export function normalizePresetVoices(config?: VideoPresetVoicesConfig): VideoPresetVoicesConfig | undefined {
    if (!config) return undefined;
    const values = parsePresetVoiceList(config.values);
    if (!values.length) return undefined;
    const limit = config.max > 0 && config.max <= MAX_PRESET_VOICES ? config.max : MAX_PRESET_VOICES;
    return { values, max: Math.min(limit, values.length) };
}

/** 解析逗号分隔的字符串或数组，保留首次出现的顺序。 */
export function parsePresetVoiceList(value?: string | string[]): string[] {
    const items = Array.isArray(value) ? value : (value ?? "").split(/[,，\s]+/);
    return [...new Set(items.map((item) => item.trim().toLowerCase()).filter(Boolean))];
}

/** 只保留当前模型声明过的音色并按 max 截断；模型不支持音色时返回空数组。 */
export function selectedPresetVoices(value: string | undefined, video?: Pick<VideoCapabilityConfig, "presetVoices">): string[] {
    const config = video?.presetVoices;
    if (!config) return [];
    return parsePresetVoiceList(value)
        .filter((voice) => config.values.includes(voice))
        .slice(0, config.max);
}

/** 已选中则取消；未选中且未满 max 时追加到末尾，顺序对应提示词里的 <AUDIO_n>。 */
export function togglePresetVoice(selected: string[], voice: string, max: number): string[] {
    if (selected.includes(voice)) return selected.filter((item) => item !== voice);
    return selected.length >= max ? selected : [...selected, voice];
}

export function formatPresetVoices(voices: string[]): string {
    return voices.join(",");
}
