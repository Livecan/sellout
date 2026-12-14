"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { ClipboardCopy, FileJson, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { AI_LISTING_INSTRUCTIONS } from "@/lib/item-json";

interface JsonImportCardProps {
  existingCategories: string[];
  /** Returns true when the text was imported. */
  onImportText: (text: string) => boolean;
  onImportFile: (file: File) => void;
}

/** Fill in the item form from JSON: paste it, choose a .json file, or drop one on the page. */
export function JsonImportCard({ existingCategories, onImportText, onImportFile }: JsonImportCardProps) {
  const [jsonText, setJsonText] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function copyAiInstructions() {
    const categoryList = existingCategories.length > 0 ? existingCategories.join(", ") : "(none yet)";
    await navigator.clipboard.writeText(AI_LISTING_INSTRUCTIONS.replace("{{EXISTING_CATEGORIES}}", categoryList));
    toast.success("Instructions copied. Paste them into your AI chat with the item's photos or notes.");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Fill in from JSON</CardTitle>
        <CardDescription>
          Paste a listing in JSON, choose a .json file, or drop it on this page. It fills in the form below; nothing is
          saved until you press “Create item”.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Textarea
          value={jsonText}
          onChange={(event) => setJsonText(event.target.value)}
          rows={5}
          placeholder='{ "title": "…", "price": 45, "categories": ["Furniture"] }'
          className="font-mono text-xs"
          aria-label="Item JSON"
        />
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={!jsonText.trim()}
            onClick={() => {
              if (onImportText(jsonText)) setJsonText("");
            }}
          >
            <Wand2 /> Fill in the form
          </Button>
          <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
            <FileJson /> Choose JSON file
          </Button>
          <Button type="button" variant="ghost" onClick={copyAiInstructions}>
            <ClipboardCopy /> Copy instructions for AI
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onImportFile(file);
              event.target.value = "";
            }}
          />
        </div>
      </CardContent>
    </Card>
  );
}
