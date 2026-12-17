export const AMAZON_SELECTORS = {
  title: ['#productTitle', 'meta[name="title"]'],
  bullets: [
    '#feature-bullets li:not(.aok-hidden) span.a-list-item',
    '#productFactsDesktopExpander li',
  ],
  description: [
    '#productDescription',
    '#aplus_feature_div',
    '#bookDescription_feature_div',
  ],
  brand: ['#bylineInfo', '#brand'],
  breadcrumbs: ['#wayfinding-breadcrumbs_feature_div li a'],
  detailRows: [
    '#productDetails_techSpec_section_1 tr',
    '#productDetails_detailBullets_sections1 tr',
    '#detailBullets_feature_div li',
  ],
};
