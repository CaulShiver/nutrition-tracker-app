# Siri Shortcut bridge

Phase 1 does not ship a native iOS binary. A Shortcut is enough to capture a meal hands-free.

## Recipe

1. Ask for Dictation and store the result as `Transcript`.
2. Ask for a context tag (`home_cooked`, `restaurant`, `packaged`, `mixed`) or default to `home_cooked`.
3. Get Contents of URL:

- Method: `POST`
- URL: `https://<host>/api/meals`
- JSON body:

```json
{
  "userId": "demo-client",
  "clientRequestId": "<Shortcut UUID>",
  "source": "shortcut",
  "contextTag": "home_cooked",
  "transcript": "<Transcript>"
}
```

Use a unique `clientRequestId` every capture so retries do not duplicate the meal. Optional voice commands in the transcript: `add …`, `edit … to …`, `delete last meal`.

Do not attach raw audio. The server only needs the transcript.
