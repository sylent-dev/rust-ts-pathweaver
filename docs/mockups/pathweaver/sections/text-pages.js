// The pages of text (4bis2, their layout 4bis3): the FAQ and the legal notice, on the paper and the fluid of the first
// visit, their foot under them, the width with « Home width ». The questions folded in rows, on the paper, the column
// of 600 pixels, the text at 14 (the owner, 2026-12-01); how a question opens and closes on « FAQ · motion »
// (js/faq.js). Three questions for now, the later steps adding theirs (the owner, 2026-12-01). Their texts are drafts
// for the owner to correct.

addSection(() => ["4 bis · The pages of text, the questions folded in rows: how they open and close, on « FAQ · motion »", [
  ["/faq · the first question open, as under its anchor", textWindow(true, faqArticle())],
  ["/legal · the legal notice", textWindow(false, legalArticle())],
]]);
