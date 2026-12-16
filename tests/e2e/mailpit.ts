import { expect } from './operations';
const origin = 'http://localhost:4200';

// Read only mail addressed to this synthetic account. Do not persist links or
// include proofs, request bodies, cookie values or full URLs in assertions.
export async function mailLink(email: string, path: string) {
  const mailpit = 'http://127.0.0.1:8025/api/v1';
  let href = '';
  await expect
    .poll(
      async () => {
        const search = await fetch(mailpit + '/search?query=' + encodeURIComponent('to:' + email));
        const { messages } = await search.json();
        for (const message of messages) {
          if (!message.To.some((to: { Address: string }) => to.Address === email)) continue;
          const { HTML } = await (await fetch(mailpit + '/message/' + message.ID)).json();
          for (const match of HTML.matchAll(/href="([^"]+)"/g)) {
            const url = URL.parse(match[1].replaceAll('&amp;', '&'));
            if (url?.origin === origin && url.pathname.startsWith(path)) {
              href = url.href;
              return true;
            }
          }
        }
        return false;
      },
      { timeout: 30000, message: 'Aguardando mensagem para a conta de teste no Mailpit' },
    )
    .toBe(true);
  return href;
}
