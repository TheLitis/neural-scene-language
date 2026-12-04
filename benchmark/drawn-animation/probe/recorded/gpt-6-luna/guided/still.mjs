// A quiet tabletop study: a learner steadies a warm ceramic cup in window light.
export function makeProject() {
  return {
    width: 384, height: 256, fps: 24, duration: 1, background: '#e9e2d3', events: {},
    assets: {
      room: { layers: [{ id: 'wall', shapes: [
        { type: 'rect', x: 0, y: 0, width: 384, height: 256, fill: '#e9e2d3' },
        { type: 'path', d: 'M 22 0 L 186 0 L 146 154 L 0 154 Z', fill: '#f5eddc', opacity: .48 },
        { type: 'path', d: 'M 0 153 L 384 153 L 384 256 L 0 256 Z', fill: '#a97952' },
        { type: 'path', d: 'M 0 155 L 384 155 L 384 165 L 0 165 Z', fill: '#c29468' },
        { type: 'path', d: 'M 0 225 L 250 231 L 384 207 L 384 256 L 0 256 Z', fill: '#956642', opacity: .58 },
        { type: 'path', d: 'M 0 225 L 250 231 L 384 207', fill: 'none', stroke: '#7d573c', strokeWidth: 2, opacity: .72 },
        { type: 'path', d: 'M 0 224 Q 110 218 212 225 T 384 219', fill: 'none', stroke: '#8e613f', strokeWidth: 1.4, opacity: .55 },
        { type: 'path', d: 'M 0 242 Q 120 236 255 243 T 384 237', fill: 'none', stroke: '#d09c69', strokeWidth: 1, opacity: .45 }
      ] }] },
      study: { layers: [
        { id: 'cast-shadow', shapes: [
          { type: 'path', d: 'M 100 160 Q 155 150 215 160 L 257 185 L 245 192 L 180 181 L 109 173 Z', fill: '#594635', opacity: .24 },
          { type: 'ellipse', cx: 205, cy: 167, rx: 55, ry: 8, fill: '#46392f', opacity: .25 }
        ] },
        { id: 'sleeve', shapes: [
          { type: 'path', d: 'M 28 256 L 41 211 Q 53 187 86 166 L 124 136 Q 143 122 163 134 L 178 148 Q 181 160 166 171 L 127 203 L 112 256 Z', fill: '#9e4334' },
          { type: 'path', d: 'M 42 225 Q 65 204 91 188 L 126 158 Q 142 145 156 147', fill: 'none', stroke: '#c1664c', strokeWidth: 3, opacity: .64 },
          { type: 'path', d: 'M 32 249 L 111 249 L 108 256 L 30 256 Z', fill: '#76352d' },
          { type: 'path', d: 'M 44 216 Q 70 194 95 179', fill: 'none', stroke: '#7d382f', strokeWidth: 1.2, opacity: .55 }
        ] },
        { id: 'forearm', shapes: [
          { type: 'path', d: 'M 110 179 Q 131 160 153 143 Q 168 132 183 142 L 207 159 Q 214 165 207 173 L 177 199 Q 162 212 148 207 L 112 193 Q 104 189 110 179 Z', fill: '#d39a70' },
          { type: 'path', d: 'M 127 179 Q 151 158 171 148 Q 183 143 193 151', fill: 'none', stroke: '#edbd8e', strokeWidth: 4, opacity: .68 },
          { type: 'path', d: 'M 116 189 Q 145 203 161 201', fill: 'none', stroke: '#a96850', strokeWidth: 2, opacity: .52 }
        ] },
        { id: 'cup-shadow', shapes: [
          { type: 'ellipse', cx: 237, cy: 162, rx: 34, ry: 7, fill: '#4b392d', opacity: .32 },
          { type: 'path', d: 'M 258 145 L 281 150 L 292 160 L 282 163 L 262 155 Z', fill: '#594435', opacity: .24 }
        ] },
        { id: 'cup', shapes: [
          { type: 'path', d: 'M 207 88 Q 241 82 270 91 L 265 143 Q 262 160 239 162 Q 216 160 212 143 Z', fill: '#d8ccb4' },
          { type: 'path', d: 'M 207 89 Q 239 96 270 91 L 269 101 Q 239 107 208 99 Z', fill: '#f3ead7' },
          { type: 'ellipse', cx: 239, cy: 91, rx: 32, ry: 9, fill: '#f4ecd9' },
          { type: 'ellipse', cx: 239, cy: 92, rx: 25, ry: 5.3, fill: '#8d5d42' },
          { type: 'ellipse', cx: 239, cy: 91, rx: 21, ry: 3.2, fill: '#5e4335', opacity: .8 },
          { type: 'path', d: 'M 264 104 Q 290 101 290 122 Q 289 140 263 140', fill: 'none', stroke: '#c9baa1', strokeWidth: 9 },
          { type: 'path', d: 'M 266 108 Q 283 106 283 122 Q 282 135 266 136', fill: 'none', stroke: '#e6dcc8', strokeWidth: 4 },
          { type: 'path', d: 'M 218 106 Q 215 127 220 144', fill: 'none', stroke: '#fff9e9', strokeWidth: 3, opacity: .75 },
          { type: 'path', d: 'M 220 151 Q 239 158 258 150', fill: 'none', stroke: '#b8a78d', strokeWidth: 1.5, opacity: .8 }
        ] },
        { id: 'grip-hand', shapes: [
          { type: 'path', d: 'M 177 134 Q 184 125 193 127 L 209 133 Q 216 136 220 144 L 225 153 Q 224 160 218 160 Q 213 160 209 153 L 204 147 L 199 154 Q 196 160 190 157 L 182 151 Q 175 147 172 143 Q 170 138 177 134 Z', fill: '#d9a178' },
          { type: 'path', d: 'M 182 132 Q 189 129 196 134 L 207 141', fill: 'none', stroke: '#efbd91', strokeWidth: 3, opacity: .7 },
          { type: 'path', d: 'M 180 143 Q 187 150 193 152', fill: 'none', stroke: '#a9664e', strokeWidth: 1.5, opacity: .65 },
          { type: 'path', d: 'M 202 136 Q 209 139 212 145', fill: 'none', stroke: '#ad6f56', strokeWidth: 1.2, opacity: .55 }
        ] }
      ] }
    },
    actors: [{ id: 'room', asset: 'room' }, { id: 'study', asset: 'study' }],
    shots: [{ id: 'still', start: 0, camera: { x: 0, y: 0, width: 384 } }]
  };
}
