// The pages of text (4bis2, their layout 4bis3): the FAQ and the legal notice, on the paper and the fluid of the first
// visit, their foot under them, the width with « Home width ». The questions folded, the text on the paper (the owner,
// 2026-12-01); twelve ways to fold them on « FAQ · fold » (js/faq-folds.js), the width of the column and the size of
// the text on the other controls. Two questions for now, the later steps adding theirs (the owner, 2026-12-01). Their
// texts are drafts for the owner to correct.

addSection(() => ["4 bis · The pages of text, the questions folded on the paper: twelve folds, three a temperature, on « FAQ · fold »", [
  ["/faq · the first question open, as under its anchor", textWindow(true, faqArticle())],
  ["/legal · the legal notice", textWindow(false, legalArticle())],
]]);
