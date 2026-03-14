// --- Interatividade ---
const btn = document.getElementById('toggleBtn');
const info = document.getElementById('hiddenText');
btn.addEventListener('click', () => {
    const isHidden = info.classList.toggle('hidden');
    btn.textContent = isHidden ? 'Mostrar Curiosidade' : 'Esconder';
});

// --- Configuração WebGL ---
const canvas = document.getElementById('glCanvas');
const gl = canvas.getContext('webgl');

if (!gl) alert('WebGL não disponível');

// Shaders permanecem os mesmos
const vsSource = `
    attribute vec4 aVertexPosition;
    uniform mat4 uMatrix;
    void main() { gl_Position = uMatrix * aVertexPosition; }
`;
const fsSource = `
    void main() { gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0); }
`;

function createShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
}

const program = gl.createProgram();
gl.attachShader(program, createShader(gl, gl.VERTEX_SHADER, vsSource));
gl.attachShader(program, createShader(gl, gl.FRAGMENT_SHADER, fsSource));
gl.linkProgram(program);

const positionLoc = gl.getAttribLocation(program, 'aVertexPosition');
const matrixLoc = gl.getUniformLocation(program, 'uMatrix');

// 8 Vértices do Cubo
const vertices = new Float32Array([
    -0.5, -0.5,  0.5,   0.5, -0.5,  0.5,   0.5,  0.5,  0.5,  -0.5,  0.5,  0.5,
    -0.5, -0.5, -0.5,   0.5, -0.5, -0.5,   0.5,  0.5, -0.5,  -0.5,  0.5, -0.5,
]);

// Índices para as arestas (Wireframe)
const indices = new Uint16Array([
    0, 1, 1, 2, 2, 3, 3, 0, // Frente
    4, 5, 5, 6, 6, 7, 7, 4, // Verso
    0, 4, 1, 5, 2, 6, 3, 7  // Conexões
]);

const vbo = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

const ibo = gl.createBuffer();
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

// Funções de Matriz Auxiliares para evitar distorção
function getProjection(angle, a, zMin, zMax) {
    const f = Math.tan(Math.PI * 0.5 - 0.5 * angle);
    const rangeInv = 1.0 / (zMin - zMax);
    return [
        f / a, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (zMin + zMax) * rangeInv, -1,
        0, 0, zMin * zMax * rangeInv * 2, 0
    ];
}

let angle = 0;
function draw() {
    angle += 0.01;
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);

    const aspect = canvas.clientWidth / canvas.clientHeight;
    let matrix = getProjection(Math.PI / 4, aspect, 0.1, 100);

    // Translação (Afastar o cubo da câmera)
    const z = -3; 
    // Rotação Simples (Y e X)
    const c = Math.cos(angle);
    const s = Math.sin(angle);

    // Matriz de Rotação + Translação combinada (Simplificada)
    const modelView = [
        c, s*s, -s*c, 0,
        0, c, s, 0,
        s, -c*s, c*c, 0,
        0, 0, z, 1
    ];

    // Multiplicação Final (Projeção * ModelView)
    function multiply(a, b) {
        let res = new Float32Array(16);
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j < 4; j++) {
                res[i * 4 + j] = a[i * 4 + 0] * b[0 * 4 + j] +
                                 a[i * 4 + 1] * b[1 * 4 + j] +
                                 a[i * 4 + 2] * b[2 * 4 + j] +
                                 a[i * 4 + 3] * b[3 * 4 + j];
            }
        }
        return res;
    }

    const finalMatrix = multiply(modelView, matrix);

    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.vertexAttribPointer(positionLoc, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(positionLoc);
    
    gl.uniformMatrix4fv(matrixLoc, false, finalMatrix);
    gl.drawElements(gl.LINES, indices.length, gl.UNSIGNED_SHORT, 0);

    requestAnimationFrame(draw);
}
draw();