# V75 fallback: 30-day CVE renewal (Q-75-05)

**Not in force.** Use this only if the Spring Boot 4 backend cannot reach production by **28 Jan 2027**. It needs the
product owner's signature, then it replaces `vulnerabilities: []` in [`.trivyignore.yaml`](../.trivyignore.yaml)
on the last Boot 3.5 commit, so CI and Render keep deploying while the upgrade is finished.

```yaml
vulnerabilities:
  - id: CVE-2026-47884
    statement: >-
      Spring MVC XsltView remote code execution. Fixed only in Spring Framework
      7 (Spring Boot 4). Not reachable here: no XsltView, view resolver or
      template engine. Renewed for 30 days, upgrade in progress (BRD V75).
      Signed by the product owner on [date].
    expired_at: 2027-03-02
  - id: CVE-2026-47890
    statement: >-
      Spring MVC SSE stream corruption with view fragments. Fixed only in
      Spring Framework 7. Not reachable here: the Dream Coach stream writes its
      own JSON frames and never uses view fragments. Renewed for 30 days,
      upgrade in progress (BRD V75). Signed by the product owner on [date].
    expired_at: 2027-03-02
```

Before signing, re-check that the backend still has no `XsltView`, `ViewResolver`, template engine, `SseEmitter` or
view fragments.
