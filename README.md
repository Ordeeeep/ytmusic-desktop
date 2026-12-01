# YouTube Music Desktop

Aplicativo desktop para Windows do **YouTube Music**, desenvolvido em **Electron + TypeScript**, com experiência inspirada no cliente oficial do Spotify.

---

## Recursos

- **Barra de título personalizada estilo Spotify**: janela sem bordas nativas com indicador ao vivo da música tocando, seletor rápido de tema, atalho para o Mini-Player e janela de Configurações.
- **Bandeja do sistema (System Tray)**: minimiza para a bandeja ao fechar (configurável) e continua tocando em segundo plano, com menu de controle rápido (Play/Pausa, Próxima, Anterior, Mini-Player, Mostrar/Ocultar).
- **Controles de mídia do Windows**: integração via `navigator.mediaSession` e botões na miniatura da barra de tarefas do Windows (*ThumbarButtons*: Anterior, Reproduzir/Pausar, Próxima).
- **Mini-Player flutuante**: janela compacta e sempre no topo (opcional) com capa desfocada ao fundo, barra de progresso clicável e controles de reprodução.
- **Temas visuais**:
  - `Spotify Dark`
  - `YouTube Music Padrão`
  - `AMOLED Preto Puro`
  - `Midnight Blue`
- **Discord Rich Presence**: exibe faixa, artista e tempo restante no seu perfil do Discord.

---

## Pré-requisitos

- [Node.js](https://nodejs.org/) 20 ou superior
- Windows 10 ou Windows 11

---

## Instalação e execução

```bash
# Clonar o repositório
git clone https://github.com/<seu-usuario>/ytmusic-desktop.git
cd ytmusic-desktop

# Instalar dependências
npm install

# Compilar e iniciar o aplicativo
npm start
```

### Gerar instalador `.exe` para Windows

```bash
npm run dist:win
```

Os arquivos `.exe` (instalador NSIS e executável portátil) serão gerados na pasta `release/`.

---

## Configurar Discord Rich Presence

1. Acesse o [Discord Developer Portal](https://discord.com/developers/applications) e crie uma nova aplicação (ex.: `YouTube Music`).
2. Copie o **Application ID** (Client ID).
3. No aplicativo, clique no ícone de **Configurações** (engrenagem na barra superior), ative **Mostrar música no Discord**, cole o ID e clique em **Salvar e Fechar**.

---

## Anúncios

O aplicativo abre o site oficial do YouTube Music e não inclui um bloqueador de anúncios. Filtros DNS podem bloquear alguns anúncios servidos por domínios separados, mas não removem anúncios inseridos no próprio fluxo de áudio do YouTube Music. Como a reprodução e os anúncios podem compartilhar a mesma infraestrutura, bloquear esses endereços pode causar falhas no player; por isso, o projeto não altera o DNS nem promete remover anúncios de músicas.

Para ouvir sem anúncios, use uma assinatura YouTube Music Premium na sua conta. A disponibilidade e os benefícios da assinatura dependem do país e dos termos atuais do YouTube.

---

## Estrutura do projeto

```text
ytmusic-desktop/
├── assets/                  # Ícones do app, bandeja e controles da barra de tarefas
├── renderer/                # Interfaces HTML/CSS/JS (titlebar, mini-player, settings)
├── scripts/
│   └── generate-assets.js   # Gerador de ícones PNG e ICO
├── src/
│   ├── discord.ts           # Integração com Discord Rich Presence
│   ├── discord-rpc.d.ts     # Declarações TypeScript para discord-rpc
│   ├── main.ts              # Processo principal do Electron (janelas, tray, IPC)
│   ├── preload-music.ts     # Preload da view do YouTube Music (captura e comandos)
│   ├── preload-ui.ts        # Bridge IPC segura para as interfaces internas
│   ├── settings.ts          # Persistência de configurações em userData/settings.json
│   ├── themes.ts            # Temas CSS injetados no YouTube Music
│   └── types.ts             # Tipos TypeScript compartilhados
├── package.json
├── tsconfig.json
└── LICENSE
```

---

## Limitações conhecidas

- **Login com conta Google no Electron**: o Google restringe o login em `accounts.google.com` dentro de WebViews embutidos para algumas contas por política de segurança ("Esse navegador ou app pode não ser seguro"). Caso isso ocorra com sua conta, o uso sem login funciona normalmente, ou você pode abrir o YouTube Music como aplicativo dedicado pelo Chrome/Edge (`--app=https://music.youtube.com`) para utilizar sua sessão autenticada e assinatura do YouTube Music Premium.

- **Serviço de terceiros**: este aplicativo é um cliente não oficial e depende do site e dos serviços do YouTube Music, que podem mudar sem aviso. O projeto não é afiliado, endossado ou patrocinado pelo Google ou pelo YouTube.

---

## Licença

Distribuído sob a licença [MIT](LICENSE).
