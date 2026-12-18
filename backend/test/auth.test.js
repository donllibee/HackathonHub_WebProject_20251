const { test } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const validate = require('../src/utils/validateAuth');
const User = require('../src/models/User');
const { tokenFor, publicUser, secret } = require('../src/utils/auth');
const { authenticate, requireAdmin } = require('../src/middleware/auth');
process.env.JWT_SECRET = 'unit-test-secret-only-at-least-32-bytes';
function response() { return { code: 200, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } }; }
test('Auth input limits, normalization and forbidden fields', () => {
  assert.deepEqual(validate({ name: ' A ', email: ' A@example.org ', password: 'Password1!' }, ['name','email','password']), {name:'A',email:'a@example.org',password:'Password1!'});
  for (const body of [null, [], {name:'A',role:'admin'}, {name:' '}, {name:'a'.repeat(101)}, {name:3}]) assert.throws(()=>validate(body,['name']));
  assert.throws(()=>validate({password:'界'.repeat(25)},['password']));
  assert.throws(()=>validate({password:'short'},['password']));
  assert.doesNotThrow(()=>validate({password:'A1!'+ 'a'.repeat(69)},['password']));
});
test('User defaults, enum and serialization never expose passwordHash', async () => {
  const user = new User({name:'A',email:'A@example.org',passwordHash:'hash'});
  assert.equal(user.role,'user'); assert.equal(user.email,'a@example.org');
  assert.equal('passwordHash' in user.toJSON(),false);
  user.role='leader'; await assert.rejects(user.validate());
  assert.deepEqual(Object.keys(publicUser(user)).sort(),['_id','email','name','onboardingCompleted','role']);
});
test('JWT HS256 contains userId, expires in two hours, rejects wrong secret', () => {
  const token=tokenFor({_id:'123'});const payload=jwt.verify(token,secret(),{algorithms:['HS256']});
  assert.equal(payload.userId,'123');assert.equal(payload.exp-payload.iat,7200);
  assert.throws(()=>jwt.verify(token,'wrong-secret'));
});
test('RBAC missing user 401, ordinary user 403, admin passes', () => {
  for(const [user,expected] of [[undefined,401],[{role:'user'},403]]) {const res=response();requireAdmin({user},res,()=>assert.fail());assert.equal(res.code,expected);}
  let next=false;requireAdmin({user:{role:'admin'}},response(),()=>{next=true});assert.ok(next);
});
test('Authentication rejects missing, malformed, expired and invalid subject tokens before DB', async () => {
  for(const header of ['', 'Basic invalid', 'Bearer bad', 'Bearer '+jwt.sign({userId:'bad'},secret()), 'Bearer '+jwt.sign({userId:'123'},secret(),{expiresIn:-1})]) {
    const res=response();await authenticate({get:()=>header},res,()=>assert.fail());assert.equal(res.code,401);
  }
});
test('Authentication loads current DB user; ignores token role and rejects removed user', async () => {
  const find=User.findById;
  try {
    const current={_id:'507f1f77bcf86cd799439011',role:'user'};
    const token=jwt.sign({userId:current._id,role:'admin'},secret());
    User.findById=async()=>current;
    const req={get:()=> 'Bearer '+token};let next=false;
    await authenticate(req,response(),()=>{next=true});assert.ok(next);assert.equal(req.user.role,'user');
    User.findById=async()=>null;const res=response();await authenticate(req,res,()=>assert.fail());assert.equal(res.code,401);
  } finally {User.findById=find;}
});
