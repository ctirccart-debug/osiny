"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

type MappingState = {
  nameField: string;
  phoneField: string;
  altPhoneField: string;
  addressField: string;
  operatorField: string;
  fatherNameField: string;
  idField: string;
  emailField: string;
};

export default function MappingPage() {
  const [demo, setDemo] = useState("9593269660");

  const [raw, setRaw] = useState<any>(null);

  const [fields, setFields] = useState<string[]>([]);

  const [rawData, setRawData] = useState<any>(null);

  const [mapping, setMapping] = useState<MappingState>({
    nameField: "",
    phoneField: "",
    altPhoneField: "",
    addressField: "",
    operatorField: "",
    fatherNameField: "",
    idField: "",
    emailField: "",
  });

  const preview = raw?.data?.results?.[0]?.raw ||
    raw?.results?.[0]?.raw ||
    raw?.results?.[0] ||
    {};

  async function detect() {
    try {
      const formData = new FormData();

      formData.set("query", demo);

      const res = await fetch("/api/search", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      setRaw(data);

      const normalizedResult =
        data?.data || data;

      const first =
        normalizedResult?.results?.[0]?.raw ||
        normalizedResult?.results?.[0] ||
        {};

      setFields(Object.keys(first));

      setRawData(data.raw || data.data || null);
    } catch (error) {
      toast.error("Detection failed");
    }
  }

  function resetDefaults() {
    setMapping({
      nameField: "name",
      phoneField: "mobile",
      altPhoneField: "alt",
      addressField: "address",
      operatorField: "operator",
      fatherNameField: "fname",
      idField: "id",
      emailField: "email",
    });

    toast.success("Default mapping restored");
  }

  async function save() {
    try {
      const res = await fetch("/api/admin/mappings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(mapping),
      });

      const data = await res.json();

      if (!data.success) {
        return toast.error(data.message || "Save failed");
      }

      toast.success("Mapping saved");
    } catch (error) {
      toast.error("Save failed");
    }
  }

  async function load() {
    try {
      const res = await fetch("/api/admin/mappings");

      const data = await res.json();

      console.log("[mapping_load]", data);

      if (!data.success) return;

      setMapping({
        nameField: data.data?.nameField || "",
        phoneField: data.data?.phoneField || "",
        altPhoneField: data.data?.altPhoneField || "",
        addressField: data.data?.addressField || "",
        operatorField: data.data?.operatorField || "",
        fatherNameField: data.data?.fatherNameField || "",
        idField: data.data?.idField || "",
        emailField: data.data?.emailField || "",
      });

      const formData = new FormData();

      formData.set("query", demo);

      const detectRes = await fetch("/api/search", {
        method: "POST",
        body: formData,
      });

      const detectJson = await detectRes.json();

      setRaw(detectJson);

      const normalized =
        detectJson?.data || detectJson;

      const first =
        normalized?.results?.[0]?.raw ||
        normalized?.results?.[0] ||
        {};

      setFields(Object.keys(first));

      setRawData(first);
    } catch (err) {
      console.error(err);
    }
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!rawData) return;

    const extracted = extractFields(rawData);

    setFields(extracted);
  }, [rawData]);

  function extractFields(obj: any): string[] {
    if (!obj || typeof obj !== "object") return [];
    return Object.keys(obj);
  }

  function SelectField({
    label,
    value,
    keyName,
  }: {
    label: string;
    value: string;
    keyName: keyof MappingState;
  }) {
    return (
      <div className="space-y-2">
        <p className="font-mono text-sm text-primary">
          {label}
        </p>

        <select
          value={value}
          onChange={(e) =>
            setMapping((prev) => ({
              ...prev,
              [keyName]: e.target.value,
            }))
          }
          className="
            h-12
            w-full
            rounded-xl
            border
            border-primary/20
            bg-[#04110a]
            px-4
            font-mono
            text-sm
            text-primary
            outline-none
            transition-all
            appearance-none
            shadow-[0_0_12px_rgba(0,255,120,0.08)]
            hover:border-primary/40
            focus:border-primary
            focus:ring-2
            focus:ring-primary/20
          "
        >
          <option
            value=""
            className="bg-black text-primary"
          >
            Select field
          </option>

          {fields.map((field) => (
            <option
              key={field}
              value={field}
              className="bg-black text-primary"
            >
              {field}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-mono text-4xl text-primary">
          Mapping Manager
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Connect provider response fields to system fields.
        </p>
      </div>

      <div className="rounded-3xl border border-primary/20 bg-black/40 p-5">
        <div className="flex gap-3">
          <input
            value={demo}
            onChange={(e) => setDemo(e.target.value)}
            className="
              h-14
              flex-1
              rounded-2xl
              border
              border-primary/20
              bg-black/50
              px-4
              text-primary
              outline-none
            "
          />

          <button
            onClick={detect}
            className="
              rounded-2xl
              bg-primary
              px-6
              text-black
              font-bold
            "
          >
            Detect
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <SelectField
          label="Name"
          value={mapping.nameField}
          keyName="nameField"
        />

        <SelectField
          label="Phone"
          value={mapping.phoneField}
          keyName="phoneField"
        />

        <SelectField
          label="Alt Phone"
          value={mapping.altPhoneField}
          keyName="altPhoneField"
        />

        <SelectField
          label="Address"
          value={mapping.addressField}
          keyName="addressField"
        />

        <SelectField
          label="Operator"
          value={mapping.operatorField}
          keyName="operatorField"
        />

        <SelectField
          label="Father Name"
          value={mapping.fatherNameField}
          keyName="fatherNameField"
        />

        <SelectField
          label="ID"
          value={mapping.idField}
          keyName="idField"
        />

        <SelectField
          label="Email"
          value={mapping.emailField}
          keyName="emailField"
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          onClick={save}
          className="
            h-14
            rounded-2xl
            bg-primary
            px-8
            font-bold
            text-black
          "
        >
          Save Mapping
        </button>

        <button
          onClick={resetDefaults}
          className="
            h-14
            rounded-2xl
            border
            border-primary/20
            bg-black/40
            px-8
            font-bold
            text-primary
          "
        >
          Reset Default
        </button>
      </div>

      <div className="rounded-3xl border border-primary/20 bg-black/40 p-5">
        <p className="mb-4 font-mono text-xl text-primary">
          Normalized Preview
        </p>

        <pre className="overflow-auto text-xs text-primary">
{JSON.stringify(
{
  name:
    preview?.[mapping.nameField] || "-",

  phone:
    preview?.[mapping.phoneField] || "-",

  altPhone:
    preview?.[mapping.altPhoneField] || "-",

  address:
    preview?.[mapping.addressField] || "-",

  operator:
    preview?.[mapping.operatorField] || "-",

  fatherName:
    preview?.[mapping.fatherNameField] || "-",

  id:
    preview?.[mapping.idField] || "-",

  email:
    preview?.[mapping.emailField] || "-",
},
null,
2
)}
        </pre>
      </div>

      {raw ? (
        <div className="rounded-3xl border border-primary/20 bg-black/40 p-5">
          <p className="mb-4 font-mono text-xl text-primary">
            Raw Response
          </p>

          <pre className="overflow-auto text-xs text-primary">
            {JSON.stringify(raw, null, 2)}
          </pre>
        </div>
      ) : null}
    </div>
  );
}
