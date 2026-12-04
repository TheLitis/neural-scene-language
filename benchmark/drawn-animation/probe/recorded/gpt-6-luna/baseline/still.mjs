const path = (d, fill, extra = {}) => ({ type: 'path', d, fill, ...extra });
const ellipse = (cx, cy, rx, ry, fill, extra = {}) => ({ type: 'ellipse', cx, cy, rx, ry, fill, ...extra });

export function makeProject() {
  const layers = [
    { id: 'wall', shapes: [
      { type: 'rect', x: 0, y: 0, width: 384, height: 256, fill: '#e8e2d4' },
      { type: 'rect', x: 0, y: 0, width: 119, height: 128, fill: '#f5f0e5' },
      { type: 'rect', x: 13, y: 0, width: 3, height: 128, fill: '#e4dccb' },
      { type: 'rect', x: 0, y: 124, width: 119, height: 4, fill: '#d8d0c0' },
      path('M 16 0 H 19 V 124 H 16 Z M 0 42 H 119 V 45 H 0 Z M 0 83 H 119 V 86 H 0 Z', '#e8e0d1')
    ] },
    { id: 'tableSide', shapes: [path('M 0 177 L 384 159 L 384 256 L 0 256 Z', '#81563d')] },
    { id: 'tableTop', shapes: [
      path('M 0 161 L 384 145 L 384 181 L 0 199 Z', '#bd8960'),
      path('M 0 161 L 384 145 L 384 150 L 0 167 Z', '#d2a27a'),
      path('M 32 177 Q 111 170 190 169 T 371 155', 'none', { stroke: '#a87350', strokeWidth: 1.2 }),
      path('M 44 187 Q 128 179 226 179 T 384 165', 'none', { stroke: '#a87350', strokeWidth: 1 }),
      path('M 24 193 Q 79 188 130 187', 'none', { stroke: '#d3a27a', strokeWidth: 1 })
    ] },
    { id: 'shadow', shapes: [
      ellipse(244, 171, 75, 12, '#5d4637', { opacity: 0.26 }),
      path('M 196 161 Q 223 165 274 158 L 315 156 Q 300 168 258 174 L 199 176 Z', '#503c30', { opacity: 0.18 })
    ] },
    { id: 'sleeve', shapes: [
      path('M 0 91 Q 34 85 69 101 Q 93 112 112 128 L 148 157 Q 159 168 149 181 Q 138 194 123 185 L 74 156 Q 42 143 0 148 Z', '#9d4937'),
      path('M 0 96 Q 34 91 62 105 Q 84 116 104 131 L 135 157 Q 141 163 137 169 Q 131 175 122 168 L 69 138 Q 38 126 0 131 Z', '#b55b43'),
      path('M 115 148 Q 130 158 151 174 L 142 184 Q 127 180 109 164 Z', '#78392f'),
      path('M 12 96 Q 39 95 59 107', 'none', { stroke: '#cb785e', strokeWidth: 2, opacity: 0.7 }),
      path('M 6 140 Q 34 136 62 146', 'none', { stroke: '#78392f', strokeWidth: 1.4, opacity: 0.7 })
    ] },
    { id: 'forearm', shapes: [
      path('M 105 129 Q 127 140 151 155 Q 174 169 196 155 L 223 136 Q 233 129 240 138 Q 247 147 237 157 L 207 182 Q 191 194 171 189 Q 151 185 133 171 L 105 153 Z', '#d99c78'),
      path('M 112 134 Q 139 149 163 164 Q 179 174 195 163 L 224 143 Q 231 138 235 143 Q 238 147 231 153 L 203 176 Q 187 188 170 182 L 139 164 Z', '#e9b18b'),
      path('M 143 159 Q 160 171 174 176 Q 188 180 201 171', 'none', { stroke: '#c98263', strokeWidth: 1.4, opacity: 0.7 })
    ] },
    { id: 'cup', shapes: [
      path('M 188 87 Q 191 83 198 83 L 275 83 Q 282 84 281 91 L 270 145 Q 267 159 253 162 L 211 162 Q 197 159 194 145 Z', '#c4b8a5'),
      path('M 191 87 Q 194 85 200 86 L 273 86 Q 278 86 277 92 L 267 143 Q 264 155 252 158 L 212 158 Q 201 156 198 143 Z', '#f4ead7'),
      path('M 199 94 Q 232 98 272 94 L 270 103 Q 235 107 197 102 Z', '#e8d9c1', { opacity: 0.7 }),
      path('M 201 145 Q 226 151 265 144 L 263 151 Q 233 160 207 153 Z', '#e0cfb7', { opacity: 0.7 }),
      path('M 200 91 Q 196 114 204 136', 'none', { stroke: '#fffaf0', strokeWidth: 2, opacity: 0.8 }),
      path('M 280 101 Q 305 100 305 121 Q 304 140 271 142', 'none', { stroke: '#c4b8a5', strokeWidth: 10 }),
      path('M 278 104 Q 299 102 300 120 Q 299 135 273 137', 'none', { stroke: '#f4ead7', strokeWidth: 6 }),
      ellipse(235, 84, 42, 8, '#b8a995'), ellipse(235, 84, 38, 6, '#f9f1e2'),
      ellipse(235, 84, 28, 3.5, '#d6c6ad')
    ] },
    { id: 'grip', shapes: [
      path('M 184 125 Q 188 115 200 114 L 220 116 Q 228 118 226 125 Q 224 132 215 131 L 201 128 Q 194 135 188 133 Q 182 131 184 125 Z', '#e9b18b'),
      path('M 185 124 Q 189 117 199 117 L 215 119', 'none', { stroke: '#f5c69e', strokeWidth: 2 }),
      ellipse(192, 119, 3.2, 1.25, '#f8d1ad', { opacity: 0.9 }),
      path('M 190 133 Q 198 139 207 133 L 215 131 Q 221 132 223 138 Q 223 145 215 147 L 197 147 Q 187 145 183 140 Q 181 136 185 133 Z', '#d99c78'),
      path('M 193 138 Q 203 143 215 139', 'none', { stroke: '#bd785d', strokeWidth: 1.2 }),
      path('M 190 147 Q 199 151 210 148 L 219 147 Q 226 149 224 155 Q 222 162 214 162 L 196 160 Q 187 158 184 153 Q 182 149 186 147 Z', '#e5a984'),
      path('M 193 153 Q 202 157 215 154', 'none', { stroke: '#c47e60', strokeWidth: 1.2 })
    ] }
  ];
  return {
    width: 384, height: 256, fps: 1, duration: 1, background: '#e8e2d4', events: {},
    assets: { still: { layers } },
    actors: [{ id: 'scene', asset: 'still' }],
    shots: [{ id: 'still', start: 0, camera: { x: 0, y: 0, width: 384 } }]
  };
}

