// SPDX-FileCopyrightText: Copyright (c) 2024-2026 Objectionary.com
// SPDX-License-Identifier: MIT

import { diagnostics } from "../src/diagnostics";
import { getParserErrors } from "../src/parser";
import { Processor } from "../src/processor";
import { EoDocumentSymbol } from "../src/eoDocumentSymbol";

const examples = ["A", "é", "😀", "😀😀"];

describe("LSP UTF-16 positions", () => {
    test.each(examples)("positions errors after %s using UTF-16 columns", value => {
        const line = `  "${value}" > s %`;
        const errors = getParserErrors(`[] > app\n${line}\n`);
        const reported = diagnostics(errors, 100, "test");
        const lexical = reported.find(error => error.message.includes("token recognition error"));
        const parser = reported.find(error => error.message.includes("no viable alternative"));
        expect(lexical?.range.start).toEqual({ line: 1, character: line.indexOf("%") });
        expect(parser?.range.start).toEqual({ line: 1, character: line.indexOf("%") - 1 });
    });
    test("preserves UTF-16 columns already produced by the native reader", () => {
        const line = '  "😀" > s ';
        const error = getParserErrors(`[] > app\n${line}\n`)[0];
        expect(error.msg).toContain("trailing whitespace");
        expect(error.column).toBe(line.length - 1);
    });
    test("uses UTF-16 columns when source lines have CRLF endings", () => {
        const line = '  "😀" > s %';
        const error = getParserErrors(`[] > app\r\n${line}\r\n`)
            .find(item => item.msg.includes("token recognition error"));
        expect(error?.line).toBe(2);
        expect(error?.column).toBe(line.indexOf("%"));
    });
    test.each(examples)("ends symbol ranges after %s at the correct column", value => {
        const line = `  "${value}" > thing`;
        const visitor = new EoDocumentSymbol();
        new Processor(`[] > app\n${line}\n`).parser.program().accept(visitor);
        const [top] = visitor.symbol();
        const [child] = top.children!;
        const end = { line: 1, character: line.length };
        expect(top.range.end).toEqual(end);
        expect(child.range.end).toEqual(end);
        expect(child.selectionRange.end).toEqual(end);
    });
});
