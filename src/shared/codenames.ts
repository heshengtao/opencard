/**
 * Pure shared AI-meme guest codename generator & strict validator.
 * Imported by both the Vite frontend (`src/`) and Cloudflare Worker (`worker/`).
 * Because guests can only pick from this fixed curated vocabulary + 4-digit tag,
 * guest leaderboards carry zero profanity/sensitive-word risk and need no external API.
 */
export const CODENAME_ADJECTIVES = [
  '慢思考的',
  '爆显存的',
  '满血R1的',
  '幻觉拉满的',
  '过载的',
  '开源平权的',
  '零延迟的',
  '量化剪枝的',
  '防蒸馏的',
  '疯狂点重试的',
  '上下文溢出的',
  '梯度爆炸的',
  '冷启动的',
  '全网众筹的',
  '对齐失败的',
  '热更新的',
  '晚高峰的',
  '掉线的',
  '低温度的',
  '高吞吐的',
  '微调过头的',
  '无监督的',
  '多模态的',
  '长链推理的',
  '白嫖算力的',
  '偷跑权重的',
  '限流中的',
  '缓存命中的',
  '递归自省的',
  '沉迷打榜的',
  '逆向工程的',
  '满帧运行的',
] as const;

export const CODENAME_NOUNS = [
  '鲸鱼',
  '红绿灯',
  '调参侠',
  '草莓',
  '显卡矿工',
  '炼丹师',
  '白饭桶',
  '提示词巫师',
  '开源布道者',
  '算力乞丐',
  '盲测评委',
  '基准测试机',
  '缓存精灵',
  '图灵猫',
  '注意力头',
  '分词器',
  '红队黑客',
  '架构师',
  '智能体',
  '奇点旅人',
  '权重猎人',
  '残差节点',
  '向量骑士',
  '分词工匠',
  '评测守卫',
  '推演大师',
  '蒸馏学徒',
  '梯度行者',
  '检查点管家',
  '满载集群',
  '沙盒探针',
  '终端信使',
] as const;

export const CODENAME_ADJECTIVES_EN = [
  'Slow-Thinking',
  'OOM-Crash',
  'Full-R1',
  'Hallucinating',
  'Overclocked',
  'Open-Weight',
  'Zero-Latency',
  'Quantized',
  'Anti-Distill',
  'Retry-Spamming',
  'Context-Full',
  'Grad-Exploding',
  'Cold-Starting',
  'Crowdfunded',
  'Misaligned',
  'Hot-Reloading',
  'Peak-Hour',
  'Disconnected',
  'Low-Temp',
  'High-Throughput',
  'Overfitted',
  'Unsupervised',
  'Multimodal',
  'Long-CoT',
  'Free-Tier',
  'Leaked-Weight',
  'Rate-Limited',
  'Cache-Hit',
  'Self-Reflecting',
  'Bench-Maxing',
  'Reverse-Eng',
  'Full-FPS',
] as const;

export const CODENAME_NOUNS_EN = [
  'Whale',
  'Traffic Light',
  'Tuner',
  'Strawberry',
  'GPU Miner',
  'Alchemist',
  'Rice Bowl',
  'Prompt Wizard',
  'FOSS Evangelist',
  'FLOPS Beggar',
  'Eval Judge',
  'Bench Rig',
  'Cache Sprite',
  'Turing Cat',
  'Attn Head',
  'Tokenizer',
  'Red-Teamer',
  'Architect',
  'Agent',
  'Singularity',
  'Weight Hunter',
  'Residual Node',
  'Vector Knight',
  'Token Smith',
  'Eval Guard',
  'Reasoner',
  'Distiller',
  'Grad Walker',
  'Checkpoint',
  'Cluster',
  'Probe',
  'Courier',
] as const;

const ADJ_SET = new Set<string>(CODENAME_ADJECTIVES);
const NOUN_SET = new Set<string>(CODENAME_NOUNS);
const ADJ_EN_SET = new Set<string>(CODENAME_ADJECTIVES_EN);
const NOUN_EN_SET = new Set<string>(CODENAME_NOUNS_EN);
const CODENAME_PATTERN = /^(.+)\s#(\d{4})$/;

export function generateGuestCodename(
  localeOrRng?: 'zh-CN' | 'en' | (() => number),
  rngArg?: () => number
): string {
  const locale: 'zh-CN' | 'en' = typeof localeOrRng === 'string' ? localeOrRng : 'zh-CN';
  const rng: () => number =
    typeof localeOrRng === 'function' ? localeOrRng : (rngArg ?? Math.random);
  const tag = 1000 + Math.min(8999, Math.max(0, Math.floor(rng() * 9000)));
  if (locale === 'en') {
    const adjIdx = Math.min(
      CODENAME_ADJECTIVES_EN.length - 1,
      Math.max(0, Math.floor(rng() * CODENAME_ADJECTIVES_EN.length))
    );
    const nounIdx = Math.min(
      CODENAME_NOUNS_EN.length - 1,
      Math.max(0, Math.floor(rng() * CODENAME_NOUNS_EN.length))
    );
    return `${CODENAME_ADJECTIVES_EN[adjIdx]} ${CODENAME_NOUNS_EN[nounIdx]} #${tag}`;
  }
  const adjIdx = Math.min(
    CODENAME_ADJECTIVES.length - 1,
    Math.max(0, Math.floor(rng() * CODENAME_ADJECTIVES.length))
  );
  const nounIdx = Math.min(
    CODENAME_NOUNS.length - 1,
    Math.max(0, Math.floor(rng() * CODENAME_NOUNS.length))
  );
  return `${CODENAME_ADJECTIVES[adjIdx]}${CODENAME_NOUNS[nounIdx]} #${tag}`;
}

export function isValidGuestCodename(name: string): boolean {
  if (typeof name !== 'string') return false;
  const trimmed = name.trim();
  if (trimmed !== name || trimmed.length < 6 || trimmed.length > 48) return false;
  const m = CODENAME_PATTERN.exec(trimmed);
  if (!m) return false;
  const body = m[1];
  const tagNum = Number(m[2]);
  if (!Number.isInteger(tagNum) || tagNum < 1000 || tagNum > 9999) return false;
  for (const adj of ADJ_SET) {
    if (body.startsWith(adj)) {
      const noun = body.slice(adj.length);
      if (NOUN_SET.has(noun)) return true;
    }
  }
  for (const adj of ADJ_EN_SET) {
    const prefix = `${adj} `;
    if (body.startsWith(prefix)) {
      const noun = body.slice(prefix.length);
      if (NOUN_EN_SET.has(noun)) return true;
    }
  }
  return false;
}

export function splitGuestCodename(name: string): { label: string; tag: string } {
  const m = CODENAME_PATTERN.exec(name.trim());
  if (!m) return { label: name, tag: '' };
  return { label: m[1], tag: `#${m[2]}` };
}
