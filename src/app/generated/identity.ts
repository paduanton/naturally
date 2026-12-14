export interface paths {
    "/api/v1/auth/csrf-cookie": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Inicializa a sessão anônima e o cookie XSRF-TOKEN. O cliente envia seu valor decodificado no cabeçalho X-XSRF-TOKEN das escritas. */
        get: operations["bootstrapCsrf"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/register": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description Somente visitante. Cria conta não verificada, inicia sessão e solicita envio de verificação. Campos protegidos não são gravados. */
        post: operations["registerAccount"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/login": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description Somente visitante. Aceita e-mail no campo email ou e-mail ou nome de usuário no campo login. Regenera a sessão. Sem bearer, remember-me ou refresh token. */
        post: operations["login"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description A identidade vem exclusivamente da sessão. */
        get: operations["currentAccount"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/logout": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description Invalida a sessão atual e renova CSRF. */
        post: operations["logout"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/sessions/others": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** @description Exige confirmação de senha há menos de 15 minutos; preserva a sessão atual e sessões de outros usuários. Repetível. */
        delete: operations["revokeOtherSessions"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/password/confirm": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description Renova apenas a prova de senha; não estende o limite absoluto da sessão. */
        post: operations["confirmPassword"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/password": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** @description Exige confirmação recente. Troca senha e invalida recuperação e todas as sessões do usuário. Exige novo login. */
        put: operations["changePassword"];
        /** @description Cria senha local somente em conta social sem senha e com e-mail verificado, após confirmação social nos últimos 15 minutos. Revoga todas as sessões e exige novo login. CSRF obrigatório. Limites de 10 por conta e 30 por IP por minuto, incluindo validações rejeitadas. Não aceita seletores de conta ou vínculo. */
        post: operations["establishLocalPassword"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/email/verify/{id}/{hash}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Prova assinada de 60 minutos e sessão do titular. Idempotente. Confirma o e-mail atual e emite evento somente após commit. */
        get: operations["verifyEmail"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/email/verification-notification": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description Reenvia somente ao ator atual; contas verificadas não recebem outra mensagem. Limite separado da confirmação do link. */
        post: operations["resendVerification"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/password/recovery": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description Somente visitante. Resposta uniforme para conta local, desconhecida, removida ou apenas social. Prova por hash no banco; mensagem enviada após a resposta. */
        post: operations["requestPasswordRecovery"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/password/reset": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description Somente visitante. Prova de uso único por 30 minutos. Consumo, troca de senha e revogação são atômicos. Não autentica o navegador. */
        post: operations["resetPassword"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/me/social-accounts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List owned social account metadata
         * @description Lists the signed-in user’s linked accounts in ascending ID order. The response includes only the link ID, provider name and link timestamp.
         */
        get: operations["listCurrentSocialAccounts"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/me/social-accounts/{account}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** @description Removes an owned link and revokes other sessions in one transaction. Requires a session, CSRF and recent authentication. The last login method returns 409. Limited to 10 requests per minute per user and 30 per IP. */
        delete: operations["removeCurrentSocialAccount"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** @description Exclui logicamente a conta da sessão e revoga suas sessões e tokens de recuperação. Exige autenticação recente. Envie Content-Type application/json e um objeto vazio. */
        delete: operations["deleteCurrentAccount"];
        options?: never;
        head?: never;
        /** @description Atualiza somente nome, username e aniversário opcional do ator da sessão com confirmação recente; null limpa birthday. Não altera e-mail/senha. */
        patch: operations["updateCurrentProfile"];
        trace?: never;
    };
    "/api/v1/users/me/email": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** @description Troca o e-mail da conta da sessão com senha local. Exige autenticação recente. Uma troca efetiva encerra as sessões e solicita verificação do novo endereço. */
        put: operations["updateCurrentEmail"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/account/restoration": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description Solicita prova de restauração somente para conta local removida. Resposta uniforme 202; prova por hash separada da recuperação de senha, entrega após resposta e validade de 30 minutos. */
        post: operations["requestAccountRestoration"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/account/restore": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description Consome prova de restauração de conta local removida. Nova senha obrigatória; consumo, restauração e revogação atômicos. Não autentica o navegador e não aceita prova de recuperação de senha. */
        post: operations["restoreAccount"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/me/phones": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Lista somente contatos ativos do ator da sessão, em ordem de ID. Vazio retorna data: []; coleção limitada a dois itens, sem paginação ou parâmetros de consulta. */
        get: operations["listCurrentPhoneContacts"];
        put?: never;
        /** @description Adiciona contato privado com sessão, CSRF e autenticação recente. Limite compartilhado com PATCH/DELETE: 10 mutações/minuto por conta e 30 por IP. Conflitos de número reservado e regras da coleção retornam erro genérico, sem identificar terceiros. */
        post: operations["addCurrentPhoneContact"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/me/phones/{phone}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** @description Exclusão lógica idempotente do próprio contato com sessão, CSRF e autenticação recente. IDs inexistentes, removidos ou de outra conta retornam 204 sem alterar terceiros. Remover o principal promove o contato restante na mesma transação. Não aceita parâmetros de consulta ou flags de exclusão física. Limite compartilhado com POST/PATCH: 10/minuto por conta e 30 por IP. */
        delete: operations["removeCurrentPhoneContact"];
        options?: never;
        head?: never;
        /** @description Atualiza somente rótulo/main do próprio contato com sessão, CSRF e confirmação recente. Promoção é transacional; não altera número/país/dono. Ausente/de outro usuário retorna 404. Limite compartilhado com POST/DELETE: 10/minuto por conta e 30 por IP. */
        patch: operations["updateCurrentPhoneContact"];
        trace?: never;
    };
    "/api/v1/auth/sessions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List recent sessions of the current user
         * @description Private paginated native server sessions within the idle lifetime. The absolute session age is checked on use. No session credential, IP, user agent or payload is exposed. Default page=1 and per_page=20; unknown query fields are rejected.
         */
        get: operations["listCurrentUserSessions"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/sessions/{session}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * Revoke one other session
         * @description Requires the native authenticated session, real CSRF and password confirmation within 15 minutes. Unknown, foreign and already revoked references return the same 204. The current reference returns 403; use logout to end it. Only an absent or empty JSON body is accepted. Budget: 10 attempts/minute per actor and 30/minute per IP, enforced with opaque keys; unavailable Redis returns 503. References are not credentials. Resolution visits only the owner sessions in batches of 100, with linear work in their count; no new session store or schema is introduced.
         */
        delete: operations["revokeCurrentUserSession"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/social/registration": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Read the guest session's pending social registration. A proof expires after ten minutes. */
        get: operations["inspectSocialRegistration"];
        put?: never;
        /** @description Create a passwordless account and sign in using the verified mailbox in the guest session. The session and CSRF token rotate on success. */
        post: operations["completeSocialRegistration"];
        /** @description Guest session and CSRF, empty JSON only. Revokes the current pending mailbox challenge/grant before invalidating the native guest session and rotating CSRF. Idempotent without pending registration. Does not delete accounts. Cache failure while revoking returns 503 rather than reporting success. A invalidação da sessão também impede concluir fluxos OAuth iniciados pelo cookie antigo. */
        delete: operations["cancelPendingSocialRegistration"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/social/{provider}/authorization": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description Sessão anônima e CSRF. O estado é vinculado à sessão, ao provedor e ao ator, com validade de dez minutos. Google e X usam PKCE S256. Corpo JSON vazio. Limite de 30 inícios por minuto por IP e 10 por minuto por ator autenticado. Provedores exigem credenciais montadas. */
        post: operations["beginSocialLogin"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/me/social-accounts/{provider}/authorization": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description Sessão autenticada, CSRF e autenticação recente. O callback revalida a confirmação e vincula a identidade à conta da sessão. Corpo JSON vazio. Limite de 30 inícios por minuto por IP e 10 por minuto por ator autenticado. Provedores exigem credenciais montadas. */
        post: operations["beginSocialLink"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/social/{provider}/confirmation": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description Sessão autenticada e CSRF. O callback confirma uma identidade social já vinculada ao titular da sessão. Corpo JSON vazio. Limite de 30 inícios por minuto por IP e 10 por minuto por ator autenticado. Provedores exigem credenciais montadas. */
        post: operations["beginSocialConfirmation"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/social/{provider}/callback": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Aceita exatamente um entre código e erro. Uma navegação de documento GET do provedor pode concluir a operação usando o cookie e o estado de uso único. O callback aceita metadados conhecidos do provedor e limita a query a 16 KiB. Parâmetros repetidos são rejeitados. Uma identidade desconhecida inicia cadastro explícito. Limite de 60 callbacks por minuto por IP. */
        get: operations["completeSocialAuthorization"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/social/registration/email": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description Guest native session, CSRF and a fresh server-side provider proof required. Sends a one-purpose token in a fragment link for the same browser; does not create users, authenticate or merge by email. Reissue invalidates the prior challenge/grant. Validity is bounded by the original ten-minute registration proof. Neutral 202 including transport failure; failed delivery revokes only its matching challenge. Limits: 3/session and 5/IP per minute. Redis unavailable fails closed. */
        post: operations["requestSocialMailboxVerification"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/social/registration/email/verify": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description POST only; token from email fragment, native guest cookie, CSRF and original provider proof required. Token has a single atomic use and original ten-minute lifetime. Wrong browser/provider context, expiry and replay are denied. A revocable server-only grant is recorded; no token/reference is returned and no account is created or logged in. Limits: 10/session and 30/IP per minute. */
        post: operations["confirmSocialMailboxOwnership"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/social/{provider}/restoration": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description Restauração explícita de conta excluída sem senha local, somente pela identidade social já vinculada. Sessão guest, JSON vazio e CSRF obrigatórios. Estado OAuth cifrado e de uso único por 10 minutos; mesmos limites de início de OAuth. Revoga sessões e provas antigas e cria sessão nativa nova. Conta com senha ou ativa retorna 409 após prova do provedor; identidade desconhecida 401. Não cria usuário nem associa por e-mail. Contas com senha usam restauração por e-mail com substituição de senha. */
        post: operations["beginSocialRestoration"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/{username}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Perfil público por username normalizado. Apenas id, name e username; não aceita e-mail. Não inicia sessão. Respostas no-store até a política de cache público ser implementada. Não aceita query ou corpo GET não vazio. Limite Redis120/min por IP, compartilhado entre usernames; indisponibilidade503, excesso429. */
        get: operations["readPublicProfile"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Diretório autenticado com projeções públicas, ordenação estável por campo permitido e id como desempate. Sem contagem total, links que ecoem parâmetros ou dados privados. page limita deslocamento; has_more indica continuação. Coleção vazia retorna200. Parâmetros desconhecidos, duplicados, arrays, inteiros não canônicos, escapes inválidos, query maior que2048 bytes e corpo GET não vazio retornam422. Texto inválido não causa500. Limites Redis:60/min por usuário e120/min por IP; indisponibilidade retorna503 e excesso429 com Retry-After. */
        get: operations["browseUsers"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        /** Format: password */
        NewPassword: string;
        /** Format: email */
        Email: string;
        Problem: {
            /** Format: uri-reference */
            type: string;
            title: string;
            status: number;
            code: string;
            correlation_id: string;
            errors?: {
                [key: string]: string[];
            };
        };
        Register: {
            /** @description Espaços externos removidos; caracteres de controle não permitidos. */
            name: string;
            username: string;
            email: components["schemas"]["Email"];
            password: components["schemas"]["NewPassword"];
            password_confirmation: components["schemas"]["NewPassword"];
        };
        Login: {
            email?: components["schemas"]["Email"];
            /** Format: password */
            password: string;
            /** @description Nome de usuário ou e-mail da conta. Envie somente este campo ou email. */
            login?: string;
        } & (unknown | unknown);
        Confirmation: {
            /** Format: password */
            password: string;
        };
        PasswordChange: {
            password: components["schemas"]["NewPassword"];
            password_confirmation: components["schemas"]["NewPassword"];
        };
        Recovery: {
            email: components["schemas"]["Email"];
        };
        Reset: {
            email: components["schemas"]["Email"];
            token: string;
            password: components["schemas"]["NewPassword"];
            password_confirmation: components["schemas"]["NewPassword"];
        };
        Created: {
            data: {
                /** Format: int64 */
                id: number;
            };
        };
        Account: {
            data: {
                /** Format: int64 */
                id: number;
                name: string;
                username: string;
                email: components["schemas"]["Email"];
                email_verified: boolean;
                /**
                 * Format: date
                 * @description Data ISO opcional, posterior a 1920-01-01 e idade calendária mínima de 7 anos na data UTC do servidor, conforme regra existente. null limpa o campo; não comprova idade/identidade.
                 */
                birthday: string | null;
            };
        };
        ProfilePatch: {
            name?: string;
            /** @description Normalizado no domínio; 4–20 caracteres ASCII alfanuméricos e no máximo um ponto/underscore interno. */
            username?: string;
            /**
             * Format: date
             * @description Data ISO opcional, posterior a 1920-01-01 e idade calendária mínima de 7 anos na data UTC do servidor, conforme regra existente. null limpa o campo; não comprova idade/identidade.
             */
            birthday?: string | null;
        } | unknown | unknown | unknown;
        EmailChange: {
            email: components["schemas"]["Email"];
        };
        PhoneContactInput: {
            label: string;
            /** @description País de duas letras; normalizado e validado contra os metadados do número. */
            country_code: string;
            /** @description E.164 canônico, compatível com celular no país declarado. FIXED_LINE_OR_MOBILE é aceito em regiões que não distinguem os tipos. Não verifica posse/ativação. */
            number: string;
            /** @description O primeiro contato precisa ser principal; no máximo dois contatos e um principal. */
            main: boolean;
        };
        PhoneContact: {
            /** Format: int64 */
            id: number;
            label: string;
            /** @description País de duas letras; normalizado e validado contra os metadados do número. */
            country_code: string;
            /** @description E.164 canônico, compatível com celular no país declarado. FIXED_LINE_OR_MOBILE é aceito em regiões que não distinguem os tipos. Não verifica posse/ativação. */
            number: string;
            /** @description O primeiro contato precisa ser principal; no máximo dois contatos e um principal. */
            main: boolean;
        };
        PhoneContactEnvelope: {
            data: components["schemas"]["PhoneContact"];
        };
        PhoneContactCollection: {
            data: components["schemas"]["PhoneContact"][];
        };
        PhoneContactPatch: {
            label?: string;
            /** @description true seleciona este contato como principal e desmarca o anterior. false não pode desmarcar o principal atual. */
            main?: boolean;
        } | unknown | unknown;
        SessionData: {
            /** @description Opaque owner-bound reference. Never an authentication credential. */
            reference: string;
            /** Format: date-time */
            last_seen_at: string;
            current: boolean;
        };
        SessionPage: {
            data: components["schemas"]["SessionData"][];
            meta: {
                current_page: number;
                per_page: number;
                total: number;
            };
        };
        SocialAccount: {
            id: number;
            /** @enum {unknown} */
            provider: "google" | "facebook" | "x";
            /** Format: date-time */
            linked_at: string | null;
        };
        SocialAccountPage: {
            data: components["schemas"]["SocialAccount"][];
            meta: {
                current_page: number;
                per_page: number;
                total: number;
            };
        };
        OAuthAuthorization: {
            data: {
                /** Format: uri */
                authorization_url: string;
            };
        };
        SocialRegistrationInput: {
            name: string;
            username: string;
            email: components["schemas"]["Email"];
        };
        SocialRegistrationPending: {
            data: {
                /** @enum {string} */
                provider: "google" | "facebook" | "x";
                /** Format: email */
                email: string | null;
                email_verified: boolean;
            };
        };
        MailboxEmailInput: {
            email: components["schemas"]["Email"];
        };
        MailboxVerificationInput: {
            token: string;
        };
        PublicProfile: {
            id: number;
            name: string;
            username: string;
        };
        PublicProfileEnvelope: {
            data: components["schemas"]["PublicProfile"];
        };
        DirectoryPage: {
            data: components["schemas"]["PublicProfile"][];
            meta: {
                page: number;
                per_page: number;
                has_more: boolean;
            };
        };
        ProfileUpdate: {
            name?: string;
            /** @description Normalizado no domínio; 4–20 caracteres ASCII alfanuméricos e no máximo um ponto/underscore interno. */
            username?: string;
            /**
             * Format: date
             * @description Data ISO opcional, posterior a 1920-01-01 e idade calendária mínima de 7 anos na data UTC do servidor, conforme regra existente. null limpa o campo; não comprova idade/identidade.
             */
            birthday?: string | null;
        } | unknown | unknown | unknown;
        EmailUpdate: {
            email: components["schemas"]["Email"];
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    bootstrapCsrf: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Operação concluída. */
            204: {
                headers: {
                    /** @description no-store */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    registerAccount: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Register"];
            };
        };
        responses: {
            /** @description Operação concluída. */
            201: {
                headers: {
                    /** @description no-store */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Created"];
                };
            };
            /** @description A operação de escrita rejeita parâmetros de query. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    login: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Login"];
            };
        };
        responses: {
            /** @description Operação concluída. */
            204: {
                headers: {
                    /** @description no-store */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description A operação de escrita rejeita parâmetros de query. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    currentAccount: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Operação concluída. */
            200: {
                headers: {
                    /** @description no-store */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Account"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    logout: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Operação concluída. */
            204: {
                headers: {
                    /** @description no-store */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description A operação de escrita rejeita parâmetros de query. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    revokeOtherSessions: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Operação concluída. */
            204: {
                headers: {
                    /** @description no-store */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description A operação de escrita rejeita parâmetros de query. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    confirmPassword: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Confirmation"];
            };
        };
        responses: {
            /** @description Operação concluída. */
            204: {
                headers: {
                    /** @description no-store */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description A operação de escrita rejeita parâmetros de query. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    changePassword: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PasswordChange"];
            };
        };
        responses: {
            /** @description Operação concluída. */
            204: {
                headers: {
                    /** @description no-store */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description A operação de escrita rejeita parâmetros de query. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    establishLocalPassword: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PasswordChange"];
            };
        };
        responses: {
            /** @description Operação concluída. */
            204: {
                headers: {
                    /** @description no-store */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    verifyEmail: {
        parameters: {
            query: {
                expires: number;
                signature: string;
            };
            header?: never;
            path: {
                id: number;
                hash: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Operação concluída. */
            204: {
                headers: {
                    /** @description no-store */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    resendVerification: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Solicitação aceita; não confirma existência de conta nem entrega de mensagem. */
            202: {
                headers: {
                    /** @description no-store */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description A operação de escrita rejeita parâmetros de query. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    requestPasswordRecovery: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Recovery"];
            };
        };
        responses: {
            /** @description Solicitação aceita; não confirma existência de conta nem entrega de mensagem. */
            202: {
                headers: {
                    /** @description no-store */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description A operação de escrita rejeita parâmetros de query. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    resetPassword: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Reset"];
            };
        };
        responses: {
            /** @description Operação concluída. */
            204: {
                headers: {
                    /** @description no-store */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description A operação de escrita rejeita parâmetros de query. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    listCurrentSocialAccounts: {
        parameters: {
            query?: {
                page?: number;
                per_page?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Private page of linked accounts. */
            200: {
                headers: {
                    /** @description no-store, private */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SocialAccountPage"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    removeCurrentSocialAccount: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Canonical positive decimal link ID within the signed 64-bit range. Invalid values return 404. */
                account: number;
            };
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": Record<string, never> | unknown[];
            };
        };
        responses: {
            /** @description Link removed or unavailable to the signed-in user. Empty response. */
            204: {
                headers: {
                    /** @description no-store, private */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Removing the link would leave the user without a login method. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    deleteCurrentAccount: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": Record<string, never>;
            };
        };
        responses: {
            /** @description Conta excluída e sessão encerrada. */
            204: {
                headers: {
                    /** @description no-store */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description A operação de escrita rejeita parâmetros de query. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    updateCurrentProfile: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ProfileUpdate"];
            };
        };
        responses: {
            /** @description Operação concluída. */
            204: {
                headers: {
                    /** @description no-store */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description A operação de escrita rejeita parâmetros de query. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    updateCurrentEmail: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["EmailUpdate"];
            };
        };
        responses: {
            /** @description Operação concluída. */
            204: {
                headers: {
                    /** @description no-store */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description A operação de escrita rejeita parâmetros de query. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    requestAccountRestoration: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Recovery"];
            };
        };
        responses: {
            /** @description Solicitação aceita; não confirma existência de conta nem entrega de mensagem. */
            202: {
                headers: {
                    /** @description no-store */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description A operação de escrita rejeita parâmetros de query. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    restoreAccount: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Reset"];
            };
        };
        responses: {
            /** @description Conta restaurada. Inicie uma nova sessão com a senha definida. */
            204: {
                headers: {
                    /** @description no-store */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description A operação de escrita rejeita parâmetros de query. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    listCurrentPhoneContacts: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Contatos privados da própria conta. */
            200: {
                headers: {
                    /** @description no-store, private */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PhoneContactCollection"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    addCurrentPhoneContact: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PhoneContactInput"];
            };
        };
        responses: {
            /** @description Contato criado. */
            201: {
                headers: {
                    /** @description no-store, private */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PhoneContactEnvelope"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    removeCurrentPhoneContact: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Inteiro decimal positivo canônico, dentro do limite int64 do servidor; inválidos retornam 404. */
                phone: number;
            };
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": Record<string, never> | unknown[];
            };
        };
        responses: {
            /** @description Contato removido ou já ausente; resposta vazia. */
            204: {
                headers: {
                    /** @description no-store, private */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    updateCurrentPhoneContact: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Inteiro decimal positivo canônico, dentro do limite int64 do servidor; inválidos retornam 404. */
                phone: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PhoneContactPatch"];
            };
        };
        responses: {
            /** @description Contato atualizado. */
            200: {
                headers: {
                    /** @description no-store, private */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PhoneContactEnvelope"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    listCurrentUserSessions: {
        parameters: {
            query?: {
                page?: number;
                per_page?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Private session page */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SessionPage"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    revokeCurrentUserSession: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                session: string;
            };
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": Record<string, never> | unknown[];
            };
        };
        responses: {
            /** @description Owned session revoked or already absent; empty response. */
            204: {
                headers: {
                    /** @description no-store, private */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description The current session must be ended using logout */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    inspectSocialRegistration: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Pending provider and email information. */
            200: {
                headers: {
                    /** @description no-store, private */
                    "Cache-Control"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: {
                            /** @enum {string} */
                            provider: "google" | "facebook" | "x";
                            /** Format: email */
                            email: string | null;
                            email_verified: boolean;
                        };
                    };
                };
            };
            /** @description Invalid input. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No current registration proof in the browser session. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description The request origin is forbidden. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description The session is already authenticated. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    completeSocialRegistration: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    name: string;
                    username: string;
                    /** Format: email */
                    email: string;
                };
            };
        };
        responses: {
            /** @description Account created and signed in. */
            201: {
                headers: {
                    /** @description no-store, private */
                    "Cache-Control"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: {
                            id: number;
                        };
                    };
                };
            };
            /** @description Invalid input. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No current registration proof in the browser session. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description The request origin is forbidden. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description The session is authenticated or the account details are already in use. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description The request body exceeds 8 KiB. */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description The request is not JSON. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description CSRF validation failed. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Invalid profile details or email ownership has not been established. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Registration rate limit reached. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Registration rate limiting is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    cancelPendingSocialRegistration: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": Record<string, never>;
            };
        };
        responses: {
            /** @description Mailbox possession proof accepted in private server session; no authentication or user creation */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    beginSocialLogin: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                provider: "google" | "facebook" | "x";
            };
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": Record<string, never> | unknown[];
            };
        };
        responses: {
            /** @description URL de autorização do provedor para a tentativa atual. */
            200: {
                headers: {
                    /** @description no-store, private */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OAuthAuthorization"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description A sessão já está autenticada. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    beginSocialLink: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                provider: "google" | "facebook" | "x";
            };
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": Record<string, never> | unknown[];
            };
        };
        responses: {
            /** @description URL de autorização do provedor para a tentativa atual. */
            200: {
                headers: {
                    /** @description no-store, private */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OAuthAuthorization"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    beginSocialConfirmation: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                provider: "google" | "facebook" | "x";
            };
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": Record<string, never> | unknown[];
            };
        };
        responses: {
            /** @description URL de autorização do provedor para a tentativa atual. */
            200: {
                headers: {
                    /** @description no-store, private */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OAuthAuthorization"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    completeSocialAuthorization: {
        parameters: {
            query: {
                state: string;
                code?: string;
                error?: string;
            };
            header?: never;
            path: {
                provider: "google" | "facebook" | "x";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Redirecionamento vazio para um caminho fixo na origem do BFF. */
            303: {
                headers: {
                    /** @description no-store, private */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    "Referrer-Policy"?: "no-referrer";
                    Location?: "/auth/complete" | "/settings/security" | "/auth/social/complete";
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            400: {
                headers: {
                    /** @description no-store, private */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    "Referrer-Policy"?: "no-referrer";
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            401: {
                headers: {
                    /** @description no-store, private */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    "Referrer-Policy"?: "no-referrer";
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            403: {
                headers: {
                    /** @description no-store, private */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    "Referrer-Policy"?: "no-referrer";
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            404: {
                headers: {
                    /** @description no-store, private */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    "Referrer-Policy"?: "no-referrer";
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            405: {
                headers: {
                    /** @description no-store, private */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    "Referrer-Policy"?: "no-referrer";
                    Allow?: "GET";
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description A identidade social já está vinculada a outra conta. */
            409: {
                headers: {
                    /** @description no-store, private */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    "Referrer-Policy"?: "no-referrer";
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            422: {
                headers: {
                    /** @description no-store, private */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    "Referrer-Policy"?: "no-referrer";
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            423: {
                headers: {
                    /** @description no-store, private */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    "Referrer-Policy"?: "no-referrer";
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            429: {
                headers: {
                    /** @description no-store, private */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    "Referrer-Policy"?: "no-referrer";
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            500: {
                headers: {
                    /** @description no-store, private */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    "Referrer-Policy"?: "no-referrer";
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details. Input values and internal details are omitted. */
            503: {
                headers: {
                    /** @description no-store, private */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    "Referrer-Policy"?: "no-referrer";
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    requestSocialMailboxVerification: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["MailboxEmailInput"];
            };
        };
        responses: {
            /** @description Solicitação aceita; não confirma existência de conta nem entrega de mensagem. */
            202: {
                headers: {
                    /** @description no-store */
                    "Cache-Control"?: string;
                    "X-Request-ID"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    confirmSocialMailboxOwnership: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["MailboxVerificationInput"];
            };
        };
        responses: {
            /** @description Mailbox possession proof accepted in private server session; no authentication or user creation */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    beginSocialRestoration: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                provider: "google" | "facebook" | "x";
            };
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": Record<string, never> | unknown[];
            };
        };
        responses: {
            /** @description Private one-time authorization URL */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OAuthAuthorization"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            419: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details, sem valores de entrada ou detalhes internos. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    readPublicProfile: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                username: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Operação concluída. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PublicProfileEnvelope"];
                };
            };
            /** @description Problem Details sem dados pessoais ou detalhes internos. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details sem dados pessoais ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details sem dados pessoais ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details sem dados pessoais ou detalhes internos. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details sem dados pessoais ou detalhes internos. */
            405: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details sem dados pessoais ou detalhes internos. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details sem dados pessoais ou detalhes internos. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details sem dados pessoais ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details sem dados pessoais ou detalhes internos. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    browseUsers: {
        parameters: {
            query?: {
                page?: number;
                per_page?: number;
                sort?: "username" | "name" | "-username" | "-name";
                /** @description Busca literal em name ou username, sem consultar e-mail. Normaliza espaços e caixa; %, _ e ! não ampliam a busca. Vazio consulta todos. */
                q?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Operação concluída. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DirectoryPage"];
                };
            };
            /** @description Problem Details sem dados pessoais ou detalhes internos. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details sem dados pessoais ou detalhes internos. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details sem dados pessoais ou detalhes internos. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details sem dados pessoais ou detalhes internos. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details sem dados pessoais ou detalhes internos. */
            405: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details sem dados pessoais ou detalhes internos. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details sem dados pessoais ou detalhes internos. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details sem dados pessoais ou detalhes internos. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Problem Details sem dados pessoais ou detalhes internos. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
}
