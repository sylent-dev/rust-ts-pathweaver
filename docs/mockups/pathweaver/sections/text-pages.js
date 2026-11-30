// The pages of text (4bis2): the FAQ and the legal notice, their top tried with « Text page top », their foot with
// the controls of the foot, the width with « Home width ». Their texts are drafts for the owner to correct.

addSection(() => ["4 bis · The FAQ and the legal notice: try « Text page top »; their texts are drafts to correct", [
  ["/faq · the anchor # of the first question shown as under the pointer", textWindow(true, faqArticle())],
  ["/legal · the legal notice", textWindow(false, legalArticle())],
]]);
