// The pages of text (4bis2, their layout 4bis3): the FAQ and the legal notice, on the paper and the fluid of the first
// visit, their foot under them, the width with « Home width ». The questions folded in rows, on the paper, sliding
// and fading as they open and close, the column of 600 pixels, the text at 14 (the owner, 2026-12-01; js/faq.js). Three questions for now, the later steps adding theirs (the owner, 2026-12-01). Their texts are drafts
// for the owner to correct.

addSection(() => ["4 bis · The pages of text: the FAQ, its questions folded in rows, and the legal notice", [
  ["/faq · the first question open, as under its anchor", textWindow(true, faqArticle())],
  ["/legal · the legal notice, in the format of that of Exile Market", textWindow(false, legalArticle(), { legal: true })],
]]);
