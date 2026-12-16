const {test,expect}=require('@playwright/test');
test.beforeEach(async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  await page.locator('.cg-launcher').click();
});
async function ask(page,text){
  await page.locator('.cg-input').fill(text);
  await page.locator('.cg-send').click();
  await expect(page.locator('.cg-send')).toBeEnabled();
  return page.locator('.cg-bot').last();
}
test('practice uses only supplied details and keeps them out of storage',async ({page})=>{
  await page.getByRole('button',{name:'Build a bullet',exact:true}).click();
  await expect(page.locator('.cg-bot').last()).toContainText('1 of 4');
  for(const text of ['Designed a private widget','using CAD','Skip','tested on a bench'])await ask(page,text);
  await expect(page.locator('.cg-bot').last()).toContainText('Designed a private widget using CAD — tested on a bench');
  expect(await page.evaluate(()=>JSON.stringify([sessionStorage,localStorage]))).not.toContain('private widget');
  for(const mode of ['Behavioral interview','Technical interview','Recruiter practice']){
    await expect(await ask(page,mode)).toContainText('1 of');
    await expect(await ask(page,'Stop practice')).toContainText('Practice ended');
  }
});
test('timed options, exact tools and chapter links',async ({page})=>{
  for(const time of ['5 minutes','10 minutes','30 minutes','1 hour','1 week']){
    await expect(await ask(page,time)).toContainText('Fair prep · '+time);
  }
  for(const [query,target] of [['Join ASME','https://org.osu.edu/asme/join/'],['Open application tracker','assets/templates/ASME_Application_Tracker.xlsx'],['Open pitch builder','#pitch-builder'],['Where is the STAR builder?','#star-story-builder']]){
    await expect((await ask(page,query)).locator('a').first()).toHaveAttribute('href',target);
  }
  await page.locator('.cg-bot').last().locator('a').click();
  await expect(page.locator('#star-story-builder')).toBeInViewport();
});
test('chapter suggestions follow navigation during a conversation',async ({page})=>{
  await ask(page,'Open STAR builder');
  await page.locator('.cg-bot').last().locator('a').click();
  await expect(page.locator('#star-story-builder')).toBeInViewport();
  await page.locator('.cg-launcher').click();
  await page.locator('.cg-topics').click();
  await expect(page.locator('.cg-bot').last()).toContainText('Behavioral interview');
});

test('hidden replies preserve follow-ups and never interrupt an exercise',async ({page})=>{
  await ask(page,'What is the STAR method?');
  const tool=await ask(page,"What's your favorite tool?");
  await expect(tool).toContainText('metric Allen key');
  await expect(tool.locator('img')).toHaveAttribute('src',/winking-head/);
  const cheer=await ask(page,'o–h!');
  await expect(cheer).toContainText('I-O!');
  await expect(cheer.locator('img')).toHaveAttribute('src',/celebrating-jump/);
  const joke=await ask(page,'Tell me a joke!');
  await expect(joke.locator('img')).toHaveAttribute('src',/laughing-head/);
  const example=await ask(page,'Show me an example');
  await expect(example).toContainText(/situation|task|action|result/i);
  await ask(page,'Behavioral interview');
  await expect(await ask(page,'O-H!')).toContainText('2 of 4');
});

test('creator clue, kindness and teasing respect career questions and practice',async ({page})=>{
  await expect(await ask(page,'Who made you?')).toContainText('Measure. Align. Tighten. Test. Hope. Everything. Works.');
  for(const [query,pose] of [['I love you Gearly','happy'],['You are useless','surprised'],['My bad','happy']]){
    await expect((await ask(page,query)).locator('img')).toHaveAttribute('src',new RegExp(pose+'-head'));
  }
  await expect((await ask(page,'Open thank you template')).locator('a').first()).toHaveAttribute('href','#post-interview-thank-you');
  await ask(page,'Behavioral interview');
  await expect(await ask(page,'You are awesome')).toContainText('2 of 4');
});

test('direct insults get specific replies without interrupting practice',async ({page})=>{
  await expect(await ask(page,'Gearly, you are useless')).toContainText('hoping');
  await expect(await ask(page,'You suck')).toContainText('keep it respectful');
  await expect(await ask(page,'Sorry')).toContainText('fresh start');
  await expect(await ask(page,'You suck')).toContainText('vacuum pump');
  await expect(await ask(page,'You are wrong')).toContainText('missed the mark');
  await ask(page,'Behavioral interview');
  await expect(await ask(page,'You are stupid')).toContainText('2 of 4');
});
