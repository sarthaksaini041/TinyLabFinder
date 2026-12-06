# Production indexing

1. In Google Search Console, choose the domain property and verify the supplied DNS TXT record, or use the exact URL-prefix property https://tinylabfinder.online/. For URL-prefix verification, set the tag's content value as GOOGLE_SITE_VERIFICATION in Vercel Production and redeploy. View the published homepage source and compare the verification value before clicking Verify.
2. Submit https://tinylabfinder.online/sitemap.xml in that property. Record the submission date, status and last read. A publicly accessible sitemap does not establish submission.
3. Inspect the home page, a model, one eligible comparison and one eligible buying page. Check the HTTP status, robots directives, rendered links and Google-selected canonical. Request indexing for representative changed pages.
4. Check the production deployment status event in GitHub Actions. Notify IndexNow compares the published sitemap with the previous accepted snapshot and includes removed URLs. Its public key text file must resolve on the canonical host. The first successful run and any run after cache expiry submit the current sitemap. Record the response in the job log.
5. Enable Vercel Speed Insights and filter field measurements by route and mobile device. Assess p75 LCP, INP and CLS after sufficient traffic. Record the time window and sample size. A Lighthouse navigation does not measure field INP.

On the Dec 5 review, the public sitemap returned 113 URLs. The fetched production homepage omitted the verification meta tag. Only the property owner can confirm DNS verification or an earlier submission in Search Console.
