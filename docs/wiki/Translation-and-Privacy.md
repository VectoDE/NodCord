# Translation and privacy

`/translate` is optional and privacy-sensitive. The bot only talks to a LibreTranslate server that the operator runs.

## How it works

- The `libretranslateUrl` database bot setting enables the command; without it the command stays off.
- Only `https` is accepted, or `http` for localhost, private networks and Docker service names. Known public instances are refused.
- Before the first translation the user sees an ephemeral notice with **Agree and translate** / **Decline**. Nothing is sent before consent.
- Consent is stored in `translation_consent` (Discord user ID, time, notice version). Changing the notice raises `TRANSLATION_CONSENT_VERSION`, so users are asked again.
- `/translate-consent revoke` marks the consent as withdrawn. The row is kept as proof of the earlier consent (Art. 7(1) GDPR) and deleted after the `translationConsentRetentionDays` database setting (default 1095 days).
- `/translate-consent status` shows the current state.

## What is not stored

The translated text is not stored by the bot. Your LibreTranslate server and any reverse proxy in front of it must not log request bodies.

## For operators

Running `/translate` makes you the controller under the GDPR. You need a privacy notice, a record of processing activities and a data processing agreement with your hosting provider. The full guide with a sample privacy notice (German and English) is [`docs/guides/translation-privacy.md`](https://github.com/VectoDE/NodCord/blob/main/docs/guides/translation-privacy.md). It is a preliminary assessment, not legal advice.
