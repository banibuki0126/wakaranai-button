# 分からないボタン

診察中、分からないところで患者さんがボタンを押し、終了ボタンを押すと会話の文字起こしが表示され、会話の全文の中で、押したところの文に下線、押した言葉に黄色地がつく Web アプリです。

- 最新版は、録音を15秒ごとに区切って Supabase の関数（`supabase/functions/transcribe`）に送り、その関数が OpenAI で文字にして返します。OpenAI の API キーは関数のシークレットにだけ置き、このリポジトリやページには入れません。
- 文字起こしの結果と設定（関数の URL・合言葉）はブラウザの中（localStorage）にだけ保存されます。音声は端末にも関数にも保存しません。
- 録音した声は OpenAI に送られ、料金がかかります。患者さんの診察で使う前に、倫理審査と同意が必要です。
- v5 以前はブラウザの音声認識（Web Speech API）を使います。iPhone・iPad の Safari では止まることがあります。
- マイクを使うため、https で配信する必要があります（GitHub Pages で動きます）。
- 使う前に医師の了承を得てください。

## 最新版を動かすための準備（Supabase）

1. Supabase のプロジェクトで Edge Function `transcribe` を作り、`supabase/functions/transcribe/index.ts` の中身を入れてデプロイする。
   - CLI なら：`supabase functions deploy transcribe --no-verify-jwt`
   - 合言葉で守るので、JWT の確認は切る（画面なら関数の設定の「Enforce JWT verification」をオフ）。
2. Edge Functions のシークレット（Secrets）に次を登録する。キーはチャットやファイルに書かない。
   - `OPENAI_API_KEY`：OpenAI の API キー
   - `APP_PASSCODE`：アプリに入れる合言葉（自分で決める）
3. アプリの「設定」に、関数の URL（`https://<プロジェクト>.supabase.co/functions/v1/transcribe`）と合言葉を入れる。
4. OpenAI の管理画面で、使いすぎを防ぐ上限（予算）を設定しておく。

## 版

- 最新版（OpenAI の文字起こし。会話の全文だけを出し、押した文に下線、押した言葉に黄色地）：https://banibuki0126.github.io/wakaranai-button/
- v9（2026年12月22日、カードに下線とマーカー、その下に全文を出す版）：https://banibuki0126.github.io/wakaranai-button/v9/
- v8（2026年12月22日、カードをなくし会話の全文1つにまとめた版）：https://banibuki0126.github.io/wakaranai-button/v8/
- v7（2026年12月22日、押した文をカードで出し、文に下線を引く版）：https://banibuki0126.github.io/wakaranai-button/v7/
- v6（2026年12月22日、OpenAI の文字起こしで、言葉にマーカーを引く版）：https://banibuki0126.github.io/wakaranai-button/v6/
- v5（2026年12月22日、ブラウザの音声認識の最後の版。設定なしで使える）：https://banibuki0126.github.io/wakaranai-button/v5/
- v4（2026年12月22日、iPhone 対策の前の版）：https://banibuki0126.github.io/wakaranai-button/v4/
- v3（2026年12月21日、2回目の改良前の版）：https://banibuki0126.github.io/wakaranai-button/v3/
- v2（2026年12月21日、1回目の改良前の版）：https://banibuki0126.github.io/wakaranai-button/v2/
- v1（2026年12月18日、最初の iPad 版。録音つき）：https://banibuki0126.github.io/wakaranai-button/v1/
