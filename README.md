<h1 align="center">Bithra · بذرة</h1>

<p align="center">
  <b>A picture and film engine that an AI agent drives with a few lines of text.</b><br>
  Describe a scene. Bithra builds it, moves it, lights it and films it, then reports what is really visible.
</p>

<p align="center">
  <img alt="Version 15.0.0" src="https://img.shields.io/badge/version-15.0.0-5b7cfa">
  <img alt="One file, 1.25 MB" src="https://img.shields.io/badge/one%20file-1.25%20MB-2ea44f">
  <img alt="No packages" src="https://img.shields.io/badge/packages-none-2ea44f">
  <img alt="MCP" src="https://img.shields.io/badge/connects%20by-MCP%20%7C%20HTTP%20%7C%20command%20line-8a63d2">
</p>

<p align="center">
  <a href="#install"><b>Install</b></a> ·
  <a href="#your-first-scene">Your first scene</a> ·
  <a href="#connect-an-ai">Connect an AI</a> ·
  <a href="#size-and-quality">Size and quality</a> ·
  <a href="docs/DEVELOPMENT.md">Development</a>
</p>

<p align="center"><img src="docs/images/sea.gif" alt="A red fishing boat moving through the sea" width="100%"></p>

<p align="center"><i>Made by Bithra from <a href="examples/sea_boat.txt">six lines of text</a>.</i></p>

No image model, no downloaded models or textures, no internet. One file, `bithra.js`, with Node and the Chrome or Edge already on your computer.

<table>
  <tr>
    <td width="50%"><img src="docs/images/car.jpg" alt="A blue car with two glasses on its bonnet, driving through a desert"><br><a href="examples/car_with_cups.txt">car_with_cups.txt</a></td>
    <td width="50%"><img src="docs/images/desert.jpg" alt="A desert road with mountains and a car far away"><br><a href="examples/desert_drive.txt">desert_drive.txt</a></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/kitchen.jpg" alt="A woman picking up a mug of coffee in a sunny room"><br><a href="examples/kitchen.txt">kitchen.txt</a></td>
    <td width="50%"><img src="docs/images/robot.jpg" alt="A white robot walking in a dark studio"><br><a href="examples/robot.txt">robot.txt</a></td>
  </tr>
</table>

These are unedited results at `normal` quality.

## Install

You need [Node](https://nodejs.org) 22 or newer, and Chrome or Edge.

**Windows:** download this repository (**Code**, then **Download ZIP**), extract it, and double-click **`INSTALL.cmd`**.

**Other systems:** `node install.js`. Only Windows has been tested so far.

The installer copies the engine to a `bithra` folder in your home folder, adds it to Claude Code as an MCP server, and draws a test picture. The first picture can take a few minutes; the last line tells you whether the full engine (Vulkan) is running.

To try it without installing anything, go straight to the next step.

## Your first scene

Save this as `scene.txt`:

```text
world sunset beach
video 4s
ali: man top=shirt:white
d: dog left=ali
@0-4 ali walk to=3,0
@0-4 d run to=3,1
cam follow
```

Then:

```sh
node bithra.js scene.txt out.mp4
```

| I want | Command |
| --- | --- |
| A film | `node bithra.js scene.txt out.mp4` |
| One picture, at second 1.5 | `node bithra.js scene.txt out.png --at=1.5` |
| Only the first second, as a test | `node bithra.js scene.txt test.mp4 --part=0-1` |
| The whole language | `node bithra.js --guide` |

There are 16 ready scenes in [`examples/`](examples).

## What it can do

- **People and animals** with real joints: walking, running, riding, dancing, drinking, throwing.
- **Anything else you can describe.** There is no template library; objects are drawn from their shape with `def`.
- **Places, weather and light**: sea, desert, street, forest, room, space, at any time of day.
- **Liquids** that pour, splash and stay in the glass.
- **Cameras and styles**: cinema, phone, dashcam, documentary, cartoon, sketch, noir and more.
- **Your own footage**: cut, join, grade and title real clips, or bring a photo to life.
- **An honest report** with every result: what is visible, what is hidden, and what was corrected.

## Connect an AI

The installer connects Claude Code. For any other MCP program, add:

```json
{ "mcpServers": { "bithra": { "command": "node", "args": ["FULL\\PATH\\bithra.js"] } } }
```

The agent gets two tools: `make` and `guide`. Only Claude Code has been tested as an MCP program.

**Without MCP**, run a local web service and POST the scene text to `/make`:

```sh
node bithra.js --http 8765
```

## Size and quality

| Option | Values |
| --- | --- |
| `--size=` | `720p` `1080p` `1440p` `4k`, with `-tall` for phones, or `WxH` |
| `--quality=` | `peek` (a quick contact sheet) `draft` `normal` `high` `ultra` |

A good way to work: `peek` first, look, fix the lines that are wrong, then `normal` or `high`.

As a guide to speed, a 1080p picture of the boat took 33 seconds at `normal` quality on an RTX 2060.

<details>
<summary><b>Settings (environment variables)</b></summary>

| Variable | Meaning |
| --- | --- |
| `BITHRA_OUT` | Folder for results |
| `BITHRA_BROWSER` | Path to Chrome or Edge |
| `BITHRA_GPU=low` | Use the power-saving graphics chip |
| `BITHRA_DEBUG=1` | Print measurements |

</details>

## Limits

- Faces and hair still look computer-made in close-up. People are best at medium distance.
- No sound is generated.
- Full quality needs a graphics card that runs Vulkan. Without it the engine still works, much slower and at lower quality.

## Remove

Run `claude mcp remove bithra -s user`, then delete the `bithra` folder in your home folder.
