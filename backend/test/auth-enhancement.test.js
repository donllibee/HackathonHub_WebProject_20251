const { test } = require('node:test');
const a = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { readSecurity } = require('../src/config/authSecurity');
const readRecovery = require('../src/config/recovery');
const { sendEmail, resetEmail } = require('../src/services/email');
const Bucket = require('../src/models/AuthRateLimit');
const { consume, loginGuard, recoveryGuard } = require('../src/middleware/recoveryRate');
const User = require('../src/models/User');
const recovery = require('../src/controllers/recovery.controller');
const config = readSecurity({ AUTH_RATE_KEY_SECRET: randomBytes(32).toString('hex') });
function response() { return { code: 200, headers: {}, set(k,v) {this.headers[k]=v;return this;}, status(n){this.code=n;return this;}, json(body){this.body=body;return this;} }; }
test('Security defaults, invalid config and provider availability', () => {
  a.equal(config.failures,5); a.equal(config.lockMinutes,5); a.equal(config.alertMinutes,30);
  a.throws(()=>readSecurity({})); a.throws(()=>readSecurity({AUTH_RATE_KEY_SECRET:config.keySecret,AUTH_TRUST_PROXY:'true'}));
  a.equal(readRecovery({}),null); a.throws(()=>readRecovery({PASSWORD_RECOVERY_ENABLED:'true'}));
});
test('Brevo config, recovery template and payload; provider/network/timeout errors', async () => {
  const env={AUTH_RATE_KEY_SECRET:config.keySecret,PASSWORD_RECOVERY_ENABLED:'true',BREVO_API_KEY:randomBytes(32).toString('hex'),EMAIL_FROM_NAME:'HackathonHub',EMAIL_FROM_ADDRESS:'sender@example.invalid',PASSWORD_RESET_ORIGIN:'http://localhost:5173'};
  const c=readRecovery(env); a.throws(()=>readRecovery({...env,EMAIL_FROM_ADDRESS:'bad'}));
  for(const mail of [resetEmail(c,'test@example.invalid','a'.repeat(64))]) {
    await sendEmail(c,mail,async(url,opts)=>{a.equal(url,'https://api.brevo.com/v3/smtp/email');a.equal(opts.headers['api-key'],c.apiKey);const b=JSON.parse(opts.body);a.deepEqual(b.sender,c.from);a.equal(b.to[0].email,mail.to);a.equal(b.htmlContent,mail.html);a.equal(b.textContent,mail.text);a.ok(opts.signal);return {ok:true,json:async()=>({messageId:'accepted-mock'})};});
  }
  for(const r of [{ok:false},{ok:true,json:async()=>({code:'provider-error'})},{ok:true,json:async()=>{throw Error();}}]) await a.rejects(sendEmail(c,{},async()=>r));
  for(const name of ['TimeoutError','TypeError']) await a.rejects(sendEmail(c,{},async()=>{throw Object.assign(Error(),{name});}));
});
test('Shared limiter quotas, opaque keys and state shared by calls; HTTP guards', async () => {
  const original=Bucket.findOneAndUpdate; const buckets=new Map();
  try {
    Bucket.findOneAndUpdate=async(query,update)=>{a.match(query._id,/^[a-f0-9]{64}$/);const count=(buckets.get(query._id)||0)+1;buckets.set(query._id,count);return {count};};
    for(const [scope,limit] of [['/login',30],['/forgot-password',5],['/reset-password',10],['recovery-email',3],['recovery-cooldown',1]]) {
      for(let i=0;i<limit;i++) a.equal((await consume(config,scope,'private-identity',900,limit)).allowed,true);
      a.equal((await consume(config,scope,'private-identity',900,limit)).allowed,false);
    }
    Bucket.findOneAndUpdate=async()=>({count:999});
    const req={socket:{remoteAddress:'127.0.0.1'},app:{locals:{authSecurityConfig:config,recoveryConfig:{...config}}},path:'/forgot-password'};
    for(const guard of [loginGuard,recoveryGuard]){const res=response();await guard(req,res,()=>a.fail('must throttle'));a.equal(res.code,429);a.ok(Number(res.headers['Retry-After'])>0);}
    Bucket.findOneAndUpdate=async()=>{throw Error('DB unavailable');};const res=response();await loginGuard(req,res,()=>a.fail());a.equal(res.code,503);
  } finally {Bucket.findOneAndUpdate=original;}
});
test('Reset rejects malformed/unknown tokens without issuing session or writing', async()=>{
  const original=User.findOne;
  try {User.findOne=async()=>null; for(const token of ['invalid','a'.repeat(64)]){const res=response();await recovery.reset({body:{token,password:'Valid-pass1!'}},res);a.equal(res.code,400);a.equal('token' in res.body,false);}}
  finally{User.findOne=original;}
});
