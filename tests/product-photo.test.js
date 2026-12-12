import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
let source=await readFile('src/catalog/ProductPhoto.tsx','utf8');
source=source.replace("import {apiUrl} from '../api';","const apiUrl=(path:string)=>path;").replace(/^const photos=.*;$/m,'const photos:Record<string,string>={};');
let {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}});
for(const pkg of ['react/jsx-runtime','react'])outputText=outputText.replaceAll('"'+pkg+'"',JSON.stringify(import.meta.resolve(pkg))).replaceAll("'"+pkg+"'",JSON.stringify(import.meta.resolve(pkg)));
const {ProductPhoto}=await import('data:text/javascript;base64,'+Buffer.from(outputText).toString('base64'));
test('new uploaded and unbundled media use prepared WebP instead of cold AVIF encoding',()=>{
 for(const src of ['/uploads/local-test.png','/api/media/11111111-2222-3333-4444-555555555555']){const html=renderToStaticMarkup(React.createElement(ProductPhoto,{src,sizes:'300px'}));assert.match(html,/format=webp/);assert.doesNotMatch(html,/format=avif/);assert.ok(html.includes('src="'+src+'"'));}
});
test('static responsive images retain their AVIF option',()=>{
 const html=renderToStaticMarkup(React.createElement(ProductPhoto,{src:'/assets/shawarma-optimized.jpg',sizes:'300px'}));assert.match(html,/image\/avif/);assert.match(html,/image\/webp/);
});
