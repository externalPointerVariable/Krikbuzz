---
trigger: always_on
---
- Keep API paths, payloads and status codes exactly as the spec says.
- Check roles on the server. Never commit secrets.
- Publish a ball only after the database commit. seq never resets.
- The LLM never writes a number into an answer.
- Every source file must be at most 100 lines of code.
