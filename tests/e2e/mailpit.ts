import { expect } from './operations';
const origin = 'http://localhost:4200';
const mailpit = 'http://127.0.0.1:8025/api/v1';

async function inbox(email: string) {
  if (!/^[a-z0-9-]+@example\.test$/i.test(email)) throw new Error('Use a conta sintética do teste.');
  const search = await fetch(mailpit + '/search?query=' + encodeURIComponent('to:' + email));
  const { messages } = await search.json();
  return messages.filter((message: { To: { Address: string }[] }) =>
    message.To.some((to) => to.Address === email),
  );
}

const subjects = {
  password: 'Suas credenciais foram atualizadas no Naturally',
  email: 'Seu e-mail foi alterado no Naturally',
  restored: 'Sua conta foi restaurada no Naturally',
};

// A welcome message and a security notice share the login URL. Check the kind,
// exact audience and absence of proofs without printing the message on failure.
export async function expectNotice(email: string, kind: keyof typeof subjects, nextEmail?: string) {
  await expect
    .poll(
      async () => {
        const notices = (await inbox(email)).filter(
          (entry: { Subject: string }) => entry.Subject === subjects[kind],
        );
        if (notices.length !== 1) return false;
        const notice = notices[0];
        if (notice.To.length !== 1 || notice.Cc?.length || notice.Bcc?.length) return false;
        const { HTML } = await (await fetch(mailpit + '/message/' + notice.ID)).json();
        const links = Array.from((HTML as string).matchAll(/href="([^"]+)"/g), (match) => match[1]);
        return (
          links.length === 1 &&
          links[0] === origin + '/auth/login' &&
          !HTML.includes(email) &&
          !(nextEmail && HTML.includes(nextEmail)) &&
          !/(token|signature)=/i.test(HTML)
        );
      },
      { timeout: 30000, message: 'Conferir o aviso privado de segurança no Mailpit' },
    )
    .toBe(true);
}

// Read only mail addressed to this synthetic account. Do not persist links or
// include proofs, request bodies, cookie values or full URLs in assertions.
export async function mailLink(email: string, path: string, previous?: string) {
  let href = '';
  await expect
    .poll(
      async () => {
        for (const message of await inbox(email)) {
          const { HTML } = await (await fetch(mailpit + '/message/' + message.ID)).json();
          for (const match of HTML.matchAll(/href="([^"]+)"/g)) {
            const url = URL.parse(match[1].replaceAll('&amp;', '&'));
            if (url?.origin === origin && url.pathname.startsWith(path) && url.href !== previous) {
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
