# Yan Renat Advocacia

Site institucional estático com API de comentários no mesmo repositório. Os comentários são publicados imediatamente e ficam armazenados no MongoDB. Visitantes comentam com nome e texto; quem cria uma conta comenta com o nome do perfil. Autores podem remover os próprios comentários, e o administrador pode remover qualquer comentário.

## Executar localmente

1. Instale o Node.js 20 ou superior.
2. Copie `.env.example` para `.env` e configure `MONGODB_URI` e `SESSION_SECRET` (um valor aleatório de pelo menos 32 bytes). `ADMIN_EMAIL` e `ADMIN_PASSWORD` são opcionais para uma conta administrativa alternativa.
3. Instale as dependências e inicie o site:

```sh
npm install
npm start
```

Abra <http://localhost:3000>. Sem `MONGODB_URI`, as páginas ainda carregam, mas a API de comentários informa que está indisponível.

## Publicar o site e a API

O GitHub pode continuar sendo o repositório do código, mas o GitHub Pages não executa Node.js nem persiste comentários. Para publicar site e API juntos, importe este mesmo repositório na Vercel e configure `MONGODB_URI` e `SESSION_SECRET`. `ADMIN_EMAIL` e `ADMIN_PASSWORD` são opcionais caso queira uma conta administrativa adicional. Use segredos fortes e mantenha todos os valores fora do Git. Os arquivos do site ficam na raiz; a função da API fica em `api/`.

Em `login.html`, qualquer visitante pode criar uma conta com nome, e-mail e senha (mínimo de 8 caracteres) ou entrar em uma conta existente. O cadastro não exige confirmação por e-mail. A conta `yan` tem acesso ao painel em `admin.html` e pode excluir qualquer comentário; usuários comuns podem remover apenas os próprios. As sessões são assinadas e guardadas em cookie `HttpOnly`, `SameSite=Strict`, com duração de oito horas. Na Vercel, as funções em `api/auth/` e `api/comentarios/` encaminham as rotas aninhadas para a mesma aplicação Express.

## API de comentários

- `GET /api/comentarios/:slug?limit=50&page=1` — lista comentários públicos do artigo.
- `POST /api/comentarios/:slug` — publica `{ "nome": "...", "texto": "..." }`; com sessão de usuário, o servidor usa o nome da conta.
- `DELETE /api/comentarios/:id` — remove com o token de visitante, a conta autora ou a sessão administrativa.
- `POST /api/auth/register` — cria uma conta com `{ "name": "...", "email": "...", "password": "..." }`.
- `POST /api/auth/login` e `POST /api/auth/logout` — iniciam e encerram sessões de usuário ou administrador.
- `GET /api/auth/session` — informa se a sessão atual está autenticada.
- `GET /api/health` — verifica o estado da API e da conexão com o banco.

Comentários são públicos. O formulário avisa para não enviar documentos, dados pessoais ou informações confidenciais de casos jurídicos.
