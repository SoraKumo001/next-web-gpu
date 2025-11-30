# next-web-gpu

Next.js で WebGPU を利用するサンプル

https://next-web-gpu.vercel.app/

```ts
//最大並列数
const MaxThread = 64;

export async function addAll(targets: number[], value: number) {
  // デバイスの取得
  const device = await navigator.gpu
    .requestAdapter()
    .then((adapter) => adapter?.requestDevice());
  if (!device) throw "No device found";
  // バッファサイズの計算
  const bufferSize = targets.length * Float32Array.BYTES_PER_ELEMENT;

  // 入力用バッファ
  const inputBuffer = device.createBuffer({
    size: bufferSize,
    usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    mappedAtCreation: true,
  });
  new Float32Array(inputBuffer.getMappedRange()).set(targets);
  inputBuffer.unmap();

  // 出力用バッファ
  const outputBuffer = device.createBuffer({
    size: bufferSize,
    usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC,
  });

  // 加算用シェーダ
  const shaderCode = `
    @group(0) @binding(0) var<storage, read> inputBuffer : array<f32>;
    @group(0) @binding(1) var<storage, read_write> outputBuffer : array<f32>;
    @compute @workgroup_size(${MaxThread})
    fn main(@builtin(global_invocation_id) index : vec3<u32>) {
      let idx = index.x;
      outputBuffer[idx] = inputBuffer[idx] + ${value};
    }
  `;

  // リソースの準備
  const shaderModule = device.createShaderModule({ code: shaderCode });
  const pipeline = device.createComputePipeline({
    layout: "auto",
    compute: {
      module: shaderModule,
    },
  });
  const bindGroup = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [
      { binding: 0, resource: { buffer: inputBuffer } },
      { binding: 1, resource: { buffer: outputBuffer } },
    ],
  });

  // 実行処理
  const commandEncoder = device.createCommandEncoder();
  const passEncoder = commandEncoder.beginComputePass();
  passEncoder.setPipeline(pipeline);
  passEncoder.setBindGroup(0, bindGroup);
  passEncoder.dispatchWorkgroups(Math.ceil(targets.length / MaxThread));
  passEncoder.end();

  // 読み出し用バッファ
  const readBuffer = device.createBuffer({
    size: bufferSize,
    usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
  });
  commandEncoder.copyBufferToBuffer(outputBuffer, 0, readBuffer, 0, bufferSize);

  // 実行の確定と処理街
  device.queue.submit([commandEncoder.finish()]);

  // 実行結果を取り出す
  await readBuffer.mapAsync(GPUMapMode.READ);
  const resultArray = new Float32Array(readBuffer.getMappedRange().slice(0));
  readBuffer.unmap();
  return Array.from(resultArray);
}
```

```ts
"use client";

import { useState } from "react";
import { addAll } from "./libs/addAll";

const srcValues = [10, 20, 30, 40, 50];

export default function Home() {
  const [value, setValue] = useState(100);
  const [result, setResult] = useState<number[]>([]);
  return (
    <div className="p-4 grid gap-2 w-3xl">
      <input
        className="input"
        type="number"
        value={value}
        onChange={(e) => setValue(Number.parseFloat(e.target.value))}
      />
      <button
        type="button"
        className="btn w-16"
        onClick={() => addAll(srcValues, value).then(setResult)}
      >
        Add
      </button>
      <pre className="p-2 border">{JSON.stringify(srcValues)}</pre>
      <pre className="p-2 border">{JSON.stringify(result)}</pre>
    </div>
  );
}
```
