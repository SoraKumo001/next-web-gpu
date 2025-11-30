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
