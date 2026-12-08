# Certification area
- Certification screens share the `.cz-*` styles in index.css (sky surfaces, thin + black Urbanist headlines, white `.cz-card`s) and the CertBadgeBurst seal-and-confetti moment; restyle there so hub, exam and results stay one design language.
- Certificate documents share certificateModel (labels, sector colours, dates, tested): the on-screen CertificateCard and the PDF CertificateDoc mirror each other, so change both together; the PDF uses hosted Urbanist via certificateFonts and hex copies of the tokens.
- /verify/:code reads only through the intentionally public SECURITY DEFINER verify_certification RPC, which returns just what the printed certificate shows; never add the private feedback report or profile fields to it.
- In the PDF, wrap a lone large Text in a fixed-height View and keep the background Svg shorter than the page, or react-pdf drops the text or adds a blank page.
