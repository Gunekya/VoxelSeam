# Connect VoxelSeam to an MCP client

[По-русски](#по-русски) · [Open the editor](https://gunekya.github.io/VoxelSeam-Minecraft-Skin-Editor/) · [Download the ZIP](https://github.com/Gunekya/VoxelSeam-Minecraft-Skin-Editor/releases/latest/download/VoxelSeam.zip)

Use a local AI client to inspect your current skin, offer a color effect or design a plugin. You decide whether to apply an effect or install a plugin. The MCP server is optional. Regular editing requires no setup.

## One-time setup

1. Install [Node.js](https://nodejs.org/) 22 or later. Extract **VoxelSeam.zip** to a location you trust. Keep the included `mcp/server.mjs` there. It uses only Node built-ins.
2. In your desktop MCP client, register a **stdio** server with command `node` and the absolute path to `mcp/server.mjs` as its sole argument. For Codex CLI, substitute the actual path in this example.

```sh
codex mcp add voxelseam -- node "/absolute/path/to/VoxelSeam/mcp/server.mjs"
```

3. Start a new client session. In Codex, check `codex mcp list`. To unregister the server later, use `codex mcp remove voxelseam`.

The client starts the process. There is no public MCP URL, background system service, dependency installation or API key. The standalone HTML needs the separate server file only when using MCP.

## Connect a project

1. Open a skin on the **same computer**. Use the official GitHub Pages site, the standalone HTML or a local server at localhost or 127.0.0.1.
2. Ask your client to run **voxelseam_connect** and show the one-time code. Paste the entire code under **Settings → MCP** and choose **Connect** within five minutes. Alternatively, press Ctrl + K, type MCP and press Enter. The browser may prompt for local network access.
3. Try “Show the front and back of my skin and suggest a cooler hue for the outer layer, excluding the head.” An offer appears as **MCP · 1**. Choose **Review**, check the area and strength, compare both versions and choose **Apply**. Use Ctrl + Z to undo. A proposed plugin requires a separate install confirmation.
4. Choose **MCP → Disconnect MCP** to stop. Changing projects or reloading the editor also ends access. Sessions last up to 30 minutes and can expire sooner if the tab sleeps. If the client reports an old connection, ask it to call **voxelseam_disconnect** before reconnecting.

## Data and limits

Only pair with a client you trust. It can forward data to its AI provider. Pairing grants read access to a summary and optional front and back images of the entire active skin, including body parts hidden with view controls. The bridge does not expose reference photos, gallery entries, file paths or account credentials. Avoid sharing the code. A client on another computer or a cloud-only client cannot use this loopback pairing directly.

| MCP tool | What it does |
| --- | --- |
| `voxelseam_connect` | Opens a temporary browser bridge on 127.0.0.1 and issues a single-use code |
| `voxelseam_inspect` | Reports model, resolution, top colors, layer and selection counts, transparent base pixels and contrasting edges. Set `image` to true for a 3D preview. Contrast may be intentional. |
| `voxelseam_propose_effect` | Offers 1–8 [color operations](plugins.md) with optional area and surface. The editor previews the current work layer and selection when you review. |
| `voxelseam_propose_plugin` | Validates an API 1 plugin supplied as a JSON string and offers it for manual installation |
| `voxelseam_disconnect` | Revokes the browser session and closes the local listener |

An offer is not an edit. One proposal may wait for review at a time. The user can decline or close the preview. No tool can run plugin code, edit files or click Apply.

## По-русски

**Первая настройка.** Нужны настольный MCP-клиент и Node.js 22 или новее. Распакуй VoxelSeam.zip и добавь в клиент сервер типа stdio с командой `node`. Единственный аргумент — полный путь к файлу `mcp/server.mjs`. Пример для Codex приведён выше. Открой новую сессию клиента. Для обычного рисования сервер не нужен.

**Подключение скина**

1. Открой скин на том же компьютере, где работает клиент. Подойдёт сайт VoxelSeam или файл VoxelSeam.html.
2. Попроси клиента «Вызови voxelseam_connect и покажи код». В течение пяти минут вставь код целиком в **Настройки → MCP** и нажми **Подключить**. Браузер может запросить доступ к локальной сети.
3. Например, попроси «Посмотри мой скин спереди и сзади. Предложи более холодный оттенок одежды, не меняя голову». Нажми **MCP · 1 → Посмотреть**. Сравни варианты и выбери **Применить** или закрой окно. Ctrl + Z отменяет эффект. Установку предложенного плагина тоже нужно подтвердить.
4. Чтобы закончить, нажми **MCP → Отключить MCP**. Смена проекта и перезагрузка страницы разрывают связь. Сеанс длится до 30 минут. Если вкладка уснула, запроси новое подключение. Если клиент видит старый сеанс, попроси его вызвать `voxelseam_disconnect`.

**Конфиденциальность.** Подключай только доверенный клиент. Он может передать своему ИИ-сервису сводку, цвета и вид всего скина спереди и сзади, включая скрытые на экране части тела. Доступа к фотографиям, галерее и файлам через эти инструменты нет. Не публикуй код подключения.
