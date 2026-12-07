import { z } from 'zod'
import { SearchTopicSchema, topicFitsCategory } from './search-topics'

export const DISCOVERY_CONTENT_POLICY =
  '禁止收录采访报道、专访、排练采访、探班花絮、宣传视频、预告片和宣发娱乐内容。剧本只收已核验完整版本，同一作品去重后最多三个版本，不虚构搜索量排名。演出与AI影视作品只收已核验可访问的完整正片，不收片段、纪录、讲座或回放目录。戏剧知识必须有机构、院校或文献原文及定位依据；未审定义不展示。发现来源冲突、版本出入或定义差异先通报用户，确认前不得进入正式库或回答证据。没有合格资源不补位，不能声称已搜尽全网。正式演出、开票、招生和报名公告可保留，不与视频预告片混淆。'

export function isExcludedMedia(value: string) {
  return /采访|採訪|访谈|訪談|专访|專訪|探班|花絮|(?:宣[传傳]|宣[发發]|推广|推廣).{0,6}(?:片|视频|視頻|短片)|[预預]告片|(?:排[练練]).{0,8}(?:视频|視頻|影像|探[访訪]|[现現]场|[纪紀][实實])|\b(?:interview|trailer|teaser)\b/i.test(
    value.normalize('NFKC'),
  )
}

export const AI_INVOLVEMENT_LABELS = {
  generated: 'AI生成',
  assisted: 'AI辅助制作',
  'about-ai': '以AI为题材',
  reference: 'AI创作资料',
  unverified: '使用情况待核验',
} as const

export const SEARCH_CATEGORIES = [
  { id: 'all', label: '全部', description: '戏剧与AI影视专业资料' },
  {
    id: 'scripts',
    label: '剧本',
    description: '经完整性核验的剧本原本、译本与改编本；不收简介、选段或受限正文申请目录',
  },
  {
    id: 'knowledge',
    label: '戏剧知识',
    description: '表演、导演、台词声乐、舞美、构作与制作理论；书目和观点标明出处',
  },
  {
    id: 'videos',
    label: '演出影像',
    description: '已核验可访问的完整舞台演出；片段、采访、纪录、讲座、宣传和预告片不收录',
  },
  {
    id: 'ai-screen',
    label: 'AI影视',
    description: 'AI电影、电视剧、短剧、漫剧、动画及创作技术；AI制作与AI题材分开标记',
  },
  {
    id: 'people',
    label: '演职人员',
    description: '有可核实戏剧作品、角色或创作教学经历的演员、导演、编剧及舞台创作人员',
  },
  {
    id: 'venues',
    label: '剧场剧团',
    description: '剧场空间、剧院机构、剧团与演出团体；单场排期和票务另分',
  },
  {
    id: 'events',
    label: '演出票讯',
    description: '具体演出版本、城市、场次、巡演与官方购票；历史影像和节展总览另分',
  },
  {
    id: 'admissions',
    label: '院校招生',
    description: '院校、戏剧专业、招生简章、申请与录取要求；统考政策另分',
  },
  {
    id: 'opportunities',
    label: '招募招聘',
    description: '有发布主体和角色或岗位的选角、试镜、演职招募及剧院招聘；课程招生另分',
  },
  {
    id: 'arts-exams',
    label: '艺考资讯',
    description: '戏剧相关统考、校考、报名、成绩与考试政策；按地区和适用年份核验',
  },
  {
    id: 'festivals',
    label: '戏剧节与工作坊',
    description: '大小戏剧节、展演单元、专业工作坊及征集报名；保留届次和有效状态',
  },
] as const

export type SearchCategory = (typeof SEARCH_CATEGORIES)[number]['id']
export const SEARCH_CATEGORY_GROUPS = [
  { id: 'all', label: '全部', categories: ['all'] },
  { id: 'works', label: '剧本影像', categories: ['scripts', 'videos'] },
  { id: 'ai-screen', label: 'AI影视', categories: ['ai-screen'] },
  { id: 'knowledge', label: '戏剧知识', categories: ['knowledge'] },
  { id: 'people-venues', label: '演职与剧场', categories: ['people', 'venues'] },
  { id: 'events-activities', label: '演出活动', categories: ['events', 'festivals'] },
  { id: 'study', label: '艺考咨询', categories: ['admissions', 'arts-exams'] },
  { id: 'opportunities', label: '招募招聘', categories: ['opportunities'] },
] as const satisfies readonly { id: string; label: string; categories: readonly SearchCategory[] }[]
export const SearchCategorySchema = z.enum(SEARCH_CATEGORIES.map(({ id }) => id))
const sourceUrl = z.url().refine((value) => {
  const url = new URL(value)
  return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password
})
export const SearchResourceSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    author: z.string().min(1).optional(),
    aliases: z.array(z.string().min(1)).optional(),
    publicSearch: z.boolean().optional(),
    formal: z.boolean().optional(),
    reviewStatus: z.string().optional(),
    sourceDocumentId: z.string().optional(),
    coverage: z.enum(['full', 'partial']).optional(),
    matchedPage: z.number().int().positive().optional(),
    excerpt: z.string().optional(),
    category: SearchCategorySchema.exclude(['all']).nullable(),
    topics: z.array(z.string()),
    subtopics: z.array(SearchTopicSchema.exclude(['all'])).optional(),
    summary: z.string().min(1),
    organization: z.string().min(1),
    url: z
      .union([
        z
          .string()
          .regex(/^\/api\/diamotif\/owner-pdf\/owner-fdrive-20261108-(?:book|play)-[a-f0-9]{16}$/),
        z
          .string()
          .regex(/^\/api\/diamotif\/script-text\/pd-script-(?:20261108|20261115)-[a-z0-9-]+$/),
        z
          .string()
          .regex(/^\/api\/diamotif\/script-text\/owner-ocr-(?:20261115|20261116)-[a-z0-9-]+$/),
        sourceUrl,
      ])
      .nullable(),
    verifiedAt: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable(),
    access: z.enum(['public', 'subscription', 'institution', 'onsite', 'mixed', 'digital']),
    rights: z.enum(['metadata-only', 'open-license', 'public-domain', 'owner-authorized']),
    recordType: z.enum([
      'resource',
      'directory',
      'production',
      'person',
      'concept',
      'bibliography',
    ]),
    theatreEvidence: z.string().min(8).optional(),
    aiEvidence: z.string().min(8).optional(),
    aiInvolvement: z
      .enum(['generated', 'assisted', 'about-ai', 'reference', 'unverified'])
      .optional(),
    sourceTier: z.enum(['official', 'professional-media', 'creator', 'platform']).optional(),
    publishedAt: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable()
      .optional(),
    applicableYear: z.string().min(1).nullable().optional(),
    contentRegion: z.enum(['mainland', 'hong-kong', 'macao']).nullable().optional(),
    sourceKind: z
      .enum([
        'announcement',
        'research',
        'professional-media',
        'creator-experience',
        'audience-review',
        'promotion',
      ])
      .optional(),
    status: z.enum(['source-directory', 'verified', 'registered', 'web-candidate']),
    sourceRefs: z
      .array(
        z.object({ title: z.string(), url: sourceUrl.optional(), locator: z.string().optional() }),
      )
      .optional(),
    definitionStatus: z.string().optional(),
    ownerApproval: z
      .object({
        batchId: z.enum([
          'intake-owner-approved-fdrive-20261108',
          'intake-pd-script-fulltexts-20261108',
          'owner-approved-review-20261115',
          'owner-approved-review-20261116',
          'owner-ocr-fulltexts-20261115',
        ]),
        reviewedAt: z.enum(['2026-11-08', '2026-11-15', '2026-11-16']),
        locator: z.string().min(8),
      })
      .optional(),
    publicationReview: z
      .object({
        status: z.enum(['approved', 'pending-user']),
        reviewedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        evidenceUrl: sourceUrl,
        locator: z.string().min(8),
      })
      .optional(),
    completeVersion: z
      .object({
        workKey: z.string().trim().min(1),
        versionKey: z.string().trim().min(1),
        author: z.string().trim().min(1),
        language: z.string().trim().min(1),
        edition: z.string().trim().min(1),
        coverage: z.literal('full'),
      })
      .optional(),
  })
  .refine((resource) => resource.category !== null || resource.status === 'web-candidate', {
    path: ['category'],
    message: '正式资料必须有明确分类，联网候选可等待分类核验。',
  })
  .refine(
    (resource) =>
      !resource.subtopics?.length ||
      (resource.category !== null &&
        resource.subtopics.every((topic) => topicFitsCategory(resource.category!, topic))),
    { path: ['subtopics'], message: '细分方向须与资料分类一致，待分类候选不预设方向。' },
  )
  .refine(
    (resource) =>
      !isExcludedMedia(`${resource.title} ${resource.topics.join(' ')}`) &&
      resource.sourceKind !== 'promotion',
    { path: ['title'], message: '采访、排练探班与宣传预告内容不予存储。' },
  )
  .refine(
    (resource) =>
      resource.category === null ||
      (resource.category === 'ai-screen'
        ? Boolean(resource.aiEvidence)
        : Boolean(resource.theatreEvidence)),
    { path: ['category'], message: 'AI影视须提供AI创作关联证据，戏剧资料须提供戏剧关联证据。' },
  )
  .refine(
    (resource) =>
      resource.category !== 'ai-screen' ||
      resource.status === 'web-candidate' ||
      resource.aiInvolvement !== undefined,
    {
      path: ['aiInvolvement'],
      message: '正式AI影视资料须标明AI参与方式；以AI为题材不等于AI制作。',
    },
  )
export type SearchResource = z.infer<typeof SearchResourceSchema>

export function isEntertainmentQuery(query: string) {
  // A quoted play title or a character's relationship is not a performer's private life.
  const text = query.normalize('NFKC').replace(/《[^》]*》/g, '')
  return /娱乐新闻|娛樂新聞|花边新闻|花邊新聞|八卦|绯闻|緋聞|狗仔|饭圈|飯圈|明星热搜|明星熱搜|(?:明星|艺人|藝人|演员|演員).{0,12}(?:恋情|戀情|私生活|隐私|隱私)|(?:恋情|戀情|私生活|隐私|隱私).{0,12}(?:明星|艺人|藝人|演员|演員)/.test(
    text,
  )
}

export function isProfessionalResource(resource: SearchResource) {
  if (isExcludedMedia(`${resource.title} ${resource.topics.join(' ')}`)) return false
  if (resource.sourceKind === 'promotion') return false
  if (isEntertainmentQuery(`${resource.title} ${resource.summary}`)) return false
  if (resource.category === 'ai-screen')
    return (
      (resource.aiEvidence?.length ?? 0) >= 8 &&
      /\bAI\b|AIGC|人工智能|生成式/i.test(resource.aiEvidence ?? '') &&
      /影视|影視|电影|電影|电视|電視|短剧|短劇|漫剧|漫劇|动画|動畫|视频|視頻|分镜|分鏡|镜头|鏡頭|film|cinema|animation|video/i.test(
        resource.aiEvidence ?? '',
      )
    )
  if (
    !/剧|劇|戏|戲|舞台|演出|表演|theatr|drama|opera|ballet|\bplays?\b/i.test(
      resource.theatreEvidence ?? '',
    )
  )
    return false
  if (resource.recordType === 'person')
    return (
      resource.status === 'verified' &&
      /剧目|劇目|角色|剧团|劇團|剧院|劇院|舞台|演出|戏剧教学|戲劇教學/.test(
        resource.theatreEvidence ?? '',
      )
    )
  return true
}
