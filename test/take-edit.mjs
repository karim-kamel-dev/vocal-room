import assert from 'node:assert/strict';
import {removeFrames,joinFrames} from '../web/take-edit.js';
const pcm=Float32Array.of(1,2,3,4,5,6);
assert.deepEqual([...removeFrames(pcm,2,4,false,0)],[1,2,5,6]);
assert.deepEqual([...removeFrames(pcm,2,4,true,0)],[1,2,0,0,5,6]);
assert.deepEqual([...pcm],[1,2,3,4,5,6]);
assert.deepEqual([...joinFrames(pcm,[Float32Array.of(7,8)],2,0)],[1,2,3,4,5,6,7,8]);
