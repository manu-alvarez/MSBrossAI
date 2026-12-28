import test from 'node:test';
import assert from 'node:assert/strict';
import {verifiedTotalDecision} from '../src/lib/compare-total.ts';
test('chooses unique minimum from complete comparable totals',()=>assert.equal(verifiedTotalDecision([['a',13],['b',10],['c',12]],true).winnerId,'b'));
test('missing totals do not yield winner',()=>assert.equal(verifiedTotalDecision([['a',13],['b',null]],true).winnerId,''));
test('mixed currency does not yield winner',()=>assert.equal(verifiedTotalDecision([['a',13],['b',10]],false).winnerId,''));
test('equal totals do not yield winner',()=>assert.equal(verifiedTotalDecision([['a',10],['b',10]],true).winnerId,''));
test('invalid, negative, duplicated input rejected',()=>{for(const values of [[['a',Infinity],['b',10]],[['a',-3],['b',10]],[['a',10],['a',20]]])assert.equal(verifiedTotalDecision(values,true).winnerId,'')});
