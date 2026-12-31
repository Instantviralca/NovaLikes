/**
 * Instagram shadowban — Learn article from approved editorial (Jan 2027).
 * Informational intent: recommendation eligibility, Account Status, fixes and duration.
 */

import type {
  ArticleContentBlock,
  ArticleInlineLink,
} from '@/types/learn-article-blocks';
import type { LearnArticleRecord } from '@/types/learn';
import { estimateReadingTimeMinutes } from '@/lib/learn/reading-time';

const SLUG = 'instagram-shadowban';
const PUBLISHED_AT = '2026-12-31T15:00:00.000Z';
const IMAGE_DIR = `/assets/images/learn/${SLUG}`;

const IG_RANKING =
  'https://about.instagram.com/blog/announcements/instagram-ranking-explained/';
const IG_RECOMMENDATIONS = 'https://help.instagram.com/653964212890722';
const IG_ACCOUNT_STATUS_MOBILE = 'https://help.instagram.com/280908123309761';
const IG_ACCOUNT_STATUS_DESKTOP = 'https://help.instagram.com/338481628002750';
const IG_CREATORS_REACH =
  'https://creators.instagram.com/blog/tips-for-improving-your-reach';
const IG_REC_AVOID = 'https://help.instagram.com/313829416281232';
const IG_ORIGINAL = 'https://creators.instagram.com/original-content-guidelines';
const IG_ORIGINAL_BLOG =
  'https://creators.instagram.com/blog/rewarding-original-creators-on-instagram';
const META_SPAM =
  'https://transparency.meta.com/policies/community-standards/spam/';
const HASHTAG_LIMIT =
  'https://www.socialmediatoday.com/news/instagram-implements-new-limits-on-hashtag-use/808309/';
const IG_FLAGGED_FOLLOWERS = 'https://help.instagram.com/1542122179895279';
const IG_GROWTH_APPS = 'https://help.instagram.com/263751177667145';

let order = 0;
function nextOrder(): number {
  order += 1;
  return order;
}

function heading(
  id: string,
  text: string,
  headingLevel: 2 | 3,
): ArticleContentBlock {
  return { id, type: 'heading', headingLevel, text, order: nextOrder() };
}

function paragraph(
  id: string,
  text: string,
  inlineLinks?: ArticleInlineLink[],
): ArticleContentBlock {
  return {
    id,
    type: 'paragraph',
    text,
    order: nextOrder(),
    ...(inlineLinks ? { inlineLinks } : {}),
  };
}

function bullets(id: string, items: string[]): ArticleContentBlock {
  return { id, type: 'bulleted_list', items, order: nextOrder() };
}

function steps(id: string, items: string[]): ArticleContentBlock {
  return { id, type: 'numbered_list', items, order: nextOrder() };
}

const BLOCKS: ArticleContentBlock[] = [
  paragraph(
    'p-answer',
    'An Instagram shadowban usually means your posts cannot be recommended to people who do not follow you. Your followers may still see them. Open Account Status in the app to check. If something is flagged, edit it, delete it or ask for a review.',
  ),

  heading('h-glance', 'At a glance', 2),
  bullets('ul-glance', [
    '“Shadowban” is not an official label. Instagram’s term is recommendation eligibility.',
    'You need a professional account to see your eligibility in Account Status.',
    'A clean Account Status with falling reach points to a different problem.',
    'Instagram publishes no fixed length for a shadowban. For unoriginal content, it uses a rolling 30-day window.',
    'A review of removed content can take up to 90 days.',
  ]),

  heading('h-real', 'Is an Instagram shadowban real?', 2),
  paragraph(
    'p-real-1',
    'The label is unofficial, but the limit behind it is real. Instagram says there is no single shared definition of shadowbanning. It does confirm that some content and accounts are kept out of recommendations.',
    [{ href: IG_RANKING, label: 'no single shared definition of shadowbanning', external: true }],
  ),
  paragraph(
    'p-real-2',
    'Recommendations are how strangers find you in Explore, Reels, Search and suggested posts. If your account loses eligibility, none of your posts will be recommended, including the ones that break no rule. Your content can still show up for followers.',
    [{ href: IG_RECOMMENDATIONS, label: 'none of your posts will be recommended', external: true }],
  ),
  paragraph(
    'p-real-3',
    'Picture an account that normally reaches 2,000 followers and 8,000 other people per post. After losing eligibility, it might still reach the 2,000. The other 8,000 would mostly vanish. (Those numbers are an example, not data from a real account.)',
  ),

  heading('h-check', 'How to check if you are shadowbanned', 2),
  paragraph(
    'p-check-1',
    'Account Status is the only check that comes from Instagram itself. Outside “shadowban tester” sites cannot see your eligibility, so skip any that ask for your password.',
  ),
  paragraph(
    'p-check-2',
    'On Android or iPhone, Instagram’s help page gives this path:',
    [{ href: IG_ACCOUNT_STATUS_MOBILE, label: 'Instagram’s help page', external: true }],
  ),
  steps('ol-check-mobile', [
    'Tap your profile picture in the bottom right.',
    'Tap the menu in the top right.',
    'Under More info and support, tap Help.',
    'Tap Account Status.',
    'Open each section and note anything flagged.',
  ]),
  paragraph(
    'p-check-3',
    'On a computer, click More, then Settings, then Account Status. Menu names can differ between app versions, so search your settings for “Account Status” if the path looks different.',
    [{ href: IG_ACCOUNT_STATUS_DESKTOP, label: 'Account Status', external: true }],
  ),
  paragraph(
    'p-check-4',
    'If you have a professional account, look for the part about recommendations. It can show a sample of the posts causing trouble and the guideline each one broke. It also covers your bio and profile photo, which many people forget to check.',
  ),

  heading('h-insights', 'Compare followers and non-followers in Insights', 3),
  paragraph(
    'p-insights-1',
    'Account Status gives you the ruling. Insights shows the effect. Instagram lets you split accounts reached into followers and non-followers and change the time frame.',
    [
      {
        href: IG_CREATORS_REACH,
        label: 'split accounts reached into followers and non-followers',
        external: true,
      },
    ],
  ),
  paragraph(
    'p-insights-2',
    'Compare the last 30 days with the 30 days before. One weak post proves nothing.',
  ),
  {
    id: 'table-insights',
    type: 'comparison_table',
    order: nextOrder(),
    headers: ['What you see', 'Likely meaning', 'What to do'],
    rows: [
      [
        'Account Status shows a flag, non-follower reach is down',
        'Your content or account is not being recommended',
        'Fix the flagged item or request a review',
      ],
      [
        'Account Status is clean, only non-follower reach is down',
        'Recent posts are not being picked up',
        'Review the topic, opening and format of those posts',
      ],
      [
        'Follower reach and non-follower reach are both down',
        'Probably not a recommendation limit',
        'Check how often you post and what your followers respond to',
      ],
      [
        'You cannot like, follow or comment',
        'A feature limit, which is a separate issue',
        'Open Features you cannot use in Account Status',
      ],
    ],
  },

  heading('h-causes', 'What causes an Instagram shadowban?', 2),
  paragraph(
    'p-causes-1',
    'Breaking the Recommendations Guidelines is the main cause. These are stricter than the Community Standards, so a post can be allowed on Instagram and still not be recommended. Instagram lists what it avoids recommending. These entries matter most to creators:',
    [{ href: IG_REC_AVOID, label: 'lists what it avoids recommending', external: true }],
  ),
  bullets('ul-causes', [
    'Reposted content. Adding a border, a watermark or a credit line does not make someone else’s work original. Since April 30, 2026, the rule covers photos and carousels as well as Reels.',
    'Sensitive topics. Examples include vaping, suggestive images, weight loss products and cosmetic surgery.',
    'Undisclosed AI media. This means realistic video, images or audio made with AI and not labeled.',
    'Unrelated long captions and organized comment groups used to push engagement.',
    'A recent Community Guidelines violation on your account.',
    'Misleading ways of building a following. Instagram names buying likes as an example.',
  ]),
  paragraph(
    'p-causes-reposts',
    'On reposts, Instagram says adding a border, watermark or credit line does not make someone else’s work original. Its April 2026 update extended that rule to photos and carousels as well as Reels.',
    [
      {
        href: IG_ORIGINAL,
        label: 'does not make someone else’s work original',
        external: true,
      },
      {
        href: IG_ORIGINAL_BLOG,
        label: 'photos and carousels as well as Reels',
        external: true,
      },
    ],
  ),

  heading('h-bought', 'What about bought likes and followers?', 3),
  paragraph(
    'p-bought-1',
    'NovaLikes sells likes and followers, so you should hear this from us plainly. Instagram says it tries not to recommend accounts that repeatedly use practices such as purchasing likes. Meta’s spam policy also prohibits buying engagement.',
    [{ href: META_SPAM, label: 'spam policy', external: true }],
  ),
  paragraph(
    'p-bought-2',
    'Buying more will not lift a shadowban, and it can make the problem worse. If your account is flagged now, do not place an order with us or anyone else.',
  ),

  heading('h-hashtags', 'Do hashtags cause a shadowban?', 3),
  paragraph(
    'p-hashtags-1',
    'We found no mention of banned hashtags in Instagram’s Recommendations Guidelines when we read them in January 2027. Many creators believe a single tag can hide a post, but Instagram has not confirmed that there. What has changed is the limit: Instagram has been moving captions to a maximum of five hashtags.',
    [{ href: HASHTAG_LIMIT, label: 'a maximum of five hashtags', external: true }],
  ),

  heading('h-fix', 'How to fix an Instagram shadowban', 2),
  paragraph(
    'p-fix-1',
    'Start with whatever Account Status names. Guessing wastes time, and deleting healthy posts removes content that may still be working for you.',
  ),
  steps('ol-fix', [
    'Edit or delete the flagged item. Check your bio, username and profile photo too.',
    'Request a review if the flag is wrong. For removed content, open Removed content, tap the post, then tap Request a review.',
    'Replace reposts with your own work. If you use someone’s clip, add narration, context or new information.',
    'Remove flagged followers. Go to your profile, tap Followers, then look for Flagged for review. Instagram says these accounts can affect your discoverability. The feature is not available to everyone yet.',
    'Cut off apps that have your login. Change your password if you gave it to a growth app. Instagram warns that such apps can gain complete access to your account.',
    'Check Account Status again after each change and write down the date.',
  ]),
  paragraph(
    'p-fix-flagged',
    'Instagram says flagged followers can affect your discoverability, and that growth apps with your login can gain complete access to your account.',
    [
      {
        href: IG_FLAGGED_FOLLOWERS,
        label: 'can affect your discoverability',
        external: true,
      },
      {
        href: IG_GROWTH_APPS,
        label: 'can gain complete access to your account',
        external: true,
      },
    ],
  ),
  paragraph(
    'p-fix-public',
    'Keep your account public while you do this. The recommendation rules apply only to public accounts, and a private Instagram account limits who can see your posts anyway. Switching back and forth too often can also trigger a temporary limit.',
    [
      {
        href: '/learn/public-vs-private-instagram-account',
        label: 'private Instagram account',
      },
    ],
  ),

  heading('h-how-long', 'How long does an Instagram shadowban last?', 2),
  paragraph(
    'p-long-1',
    'Instagram gives no general number of days. We found no support for claims such as “14 days” or “three weeks” on the help pages we read.',
  ),
  paragraph(
    'p-long-2',
    'Two official time frames can help you plan. An account limited for unoriginal content can recover once most of its recent posts are original within a rolling 30-day period. A review of removed content may take up to 90 days, and Instagram says it may close some requests without reviewing them.',
    [
      {
        href: IG_ORIGINAL,
        label: 'within a rolling 30-day period',
        external: true,
      },
      {
        href: IG_ACCOUNT_STATUS_MOBILE,
        label: 'may take up to 90 days',
        external: true,
      },
    ],
  ),

  heading('h-clean', 'Account Status is clean but reach is still down', 2),
  paragraph(
    'p-clean-1',
    'You are probably dealing with weak performance and not a restriction. Being eligible does not guarantee that Instagram will recommend a post.',
  ),
  paragraph(
    'p-clean-2',
    'Open your last ten posts in Insights and compare their non-follower reach. Look at what the top three share, such as topic, length or the first line. Make your next three posts closer to those, then compare again.',
  ),
  paragraph(
    'p-clean-3',
    'Our guides on how the Instagram algorithm works and how Reels views are counted explain the numbers you will see. If your follower count is falling too, read why Instagram followers drop.',
    [
      { href: '/learn/how-instagram-algorithm-works', label: 'how the Instagram algorithm works' },
      {
        href: '/learn/how-instagram-reels-views-are-counted',
        label: 'how Reels views are counted',
      },
      {
        href: '/learn/why-instagram-followers-drop',
        label: 'why Instagram followers drop',
      },
    ],
  ),

  heading('h-next', 'What to do next', 2),
  paragraph(
    'p-next-1',
    'Open Account Status today and take a screenshot. Fix one flagged item, then check again in a week. If nothing is flagged, spend that time on better posts. Our guide to growing Instagram followers organically is a good place to start.',
    [
      {
        href: '/learn/how-to-grow-instagram-followers-organically',
        label: 'growing Instagram followers organically',
      },
    ],
  ),
];

const CONTENT = BLOCKS.map((block) => {
  if (block.type === 'paragraph') return block.text;
  if (block.type === 'heading') return block.text;
  if (block.type === 'bulleted_list' || block.type === 'numbered_list') {
    return block.items.join(' ');
  }
  if (block.type === 'comparison_table') {
    return [...block.headers, ...block.rows.flat()].join(' ');
  }
  return '';
})
  .filter(Boolean)
  .join('\n\n');

export const INSTAGRAM_SHADOWBAN_ARTICLE: LearnArticleRecord = {
  id: 'learn-article-instagram-shadowban',
  slug: SLUG,
  title: 'Instagram Shadowban: How to Check and Fix It',
  excerpt:
    'An Instagram shadowban usually means your posts are not recommended to non-followers. Here is how to check Account Status, fix flagged content and what Instagram says about duration.',
  content: CONTENT,
  blocks: BLOCKS,
  category: 'instagram',
  tags: ['algorithm', 'reach', 'creator'],
  authorId: 'author-novalikes-editorial',
  featuredImage: {
    src: `${IMAGE_DIR}/featured.png`,
    alt: 'Instagram Account Status on a phone next to a checklist for checking recommendation eligibility',
    width: 1600,
    height: 900,
    priority: true,
  },
  readingTime: estimateReadingTimeMinutes(CONTENT),
  publishedAt: PUBLISHED_AT,
  updatedAt: PUBLISHED_AT,
  showModifiedDate: false,
  seo: {
    title: 'Instagram Shadowban: How to Check and Fix It',
    description:
      'Instagram shadowban explained: check Account Status, compare follower vs non-follower reach, fix flagged posts and how long limits can last.',
    canonicalPath: `/learn/${SLUG}`,
    ogImage: `${IMAGE_DIR}/featured.png`,
    keywords: [
      'instagram shadowban',
      'how to check instagram shadowban',
      'how to fix instagram shadowban',
      'instagram shadowban test',
      'instagram recommendation eligibility',
      'instagram account status',
    ],
  },
  relatedServices: [
    'buy-instagram-views',
    'buy-instagram-likes',
    'buy-instagram-followers',
  ],
  relatedArticles: [
    'why-instagram-followers-drop',
    'how-instagram-algorithm-works',
    'how-instagram-reels-views-are-counted',
    'public-vs-private-instagram-account',
    'how-to-grow-instagram-followers-organically',
  ],
  featured: false,
  published: true,
  status: 'published',
  scheduledAt: PUBLISHED_AT,
  editorialApproved: true,
  seoReviewed: true,
  contentReviewed: true,
  lastEditorialUpdate: PUBLISHED_AT,
  keyTakeaways: [
    '“Shadowban” is informal; Instagram controls recommendation eligibility for Explore, Reels and suggested posts.',
    'Account Status is the official check. Skip third-party shadowban testers that ask for your password.',
    'Compare follower and non-follower reach in Insights over 30-day periods, not on one post.',
    'Instagram gives no fixed shadowban length; unoriginal-content limits use a rolling 30-day window.',
    'Buying likes or followers will not lift a limit and can add more risk while you are flagged.',
  ],
  faqs: [
    {
      id: 'faq-1',
      question: 'Can I check for a shadowban without a professional account?',
      answer:
        'Partly. Any account can use Account Status to see removed content and blocked features. Instagram’s help page describes recommendation eligibility as something professional accounts can view.',
      schemaEligible: true,
    },
    {
      id: 'faq-2',
      question: 'Can my followers tell that I am shadowbanned?',
      answer:
        'Instagram’s help pages do not describe any public label for it. Followers can still see your posts, so most will not notice a change.',
      schemaEligible: true,
    },
    {
      id: 'faq-3',
      question: 'Should I delete my account and start again?',
      answer:
        'No. You would lose your followers and your history, and the same content could be limited on a new account. Fix the flagged item or request a review first.',
      schemaEligible: true,
    },
    {
      id: 'faq-4',
      question: 'Does a watermark limit my Reels?',
      answer:
        'It can. Instagram says it is less likely to recommend content with noticeable watermarks. Export a clean copy from your editor before you upload.',
      schemaEligible: true,
    },
  ],
};