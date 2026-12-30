# Working on Bithra

Edit the files in `src/`, never `bithra.js`: it is built from them.

```sh
node tools/build2.js        # joins src into bithra.js
node --check bithra.js      # syntax
node t/pg.js                # the first line must say: ran
node t/mcp.js bithra.js     # one short film over MCP
```

Then render at least one real scene and look at it. The last line of the output must mention Vulkan.

## Map

| Files | What they do |
| --- | --- |
| `72_figure` `74_face` | Bodies, clothes, faces |
| `73_beast` | Animals |
| `82_motion` `83_act` | Movement and deeds |
| `84_fluid` | Liquids |
| `30_light` `31_path` `29_ray` | Light |
| `80_director` | Camera |
| `84_press` | Video compression |
| `86_tape` `89_reel` | Editing real footage |
| `89_alive` | Bringing photos to life |
| `server.js` | MCP, HTTP and the command line |
| `guide.txt` `brief.txt` | The language, in full and as the agent first sees it |

## Tools and tests

- `tools/rep.js` replaces text safely: it prints `!!` when the text is not there.
- `t/sw.js` tiles stills from several scenes. It needs `ffmpeg`; the engine does not.
- `t/sw.js` and `t/mcpfilm.js` must run from the project folder.

## Traps

- Do not change the string `'uniform float uGl;\nvoid main(){'` in `30_light.js`. `31_path.js` cuts the code at that point.
- After a shader error the engine falls back to plain graphics and remembers it in `bithra-warm/plain-graphics` in the temp folder. Delete that file once the shader is fixed.
- `BITHRA_DEBUG=1` prints measurements and `BITHRA_TIME=1` prints timings. `console.log` inside the page does not reach the terminal.
