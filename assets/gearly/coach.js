/* Local practice. Answers live only in the active exercise. */
window.createPacketCoach = function () {
  'use strict';
  const links = {
    join: ['Join ASME OSU', 'https://org.osu.edu/asme/join/'],
    events: ['Check the chapter calendar', 'https://org.osu.edu/asme/calendar/'],
    points: ['Member points', 'https://org.osu.edu/asme/member-points-page/'],
    tracker: ['Download application tracker (.xlsx)', 'assets/templates/ASME_Application_Tracker.xlsx']
  };
  const titles = {
    bullets:'résumé bullet builder', 'star-story-builder':'STAR story builder',
    'pitch-builder':'pitch builder', 'offer-compare':'offer comparison',
    'post-interview-thank-you':'thank-you template', 'fair-quick-plan':'30-minute plan',
    start:'dated planner', technical:'technical interview guide', careerfair:'career fair guide'
  };
  const plans = {
    '5 minutes':'0–2 min · Pick one employer and one role.\n2–4 min · Rehearse your name, major and one relevant project.\n4–5 min · Ask what a new intern would work on.',
    '10 minutes':'0–3 min · Choose a booth and check the role.\n3–6 min · Practice a 30-second introduction.\n6–8 min · Pick one project result to discuss.\n8–10 min · Prepare a question and a place to record the next step.',
    '30 minutes':'0–5 min · Check registration and save your résumé PDF.\n5–15 min · Pick three employers, a role and a question for each.\n15–25 min · Improve one bullet, save your PDF and practice your pitch twice.\n25–30 min · Map your booths and prepare follow-up notes.',
    '1 hour':'0–15 min · Research three employers and their roles.\n15–30 min · Tailor your résumé.\n30–45 min · Rehearse your pitch and a project story.\n45–60 min · Plan your route, questions and follow-up.',
    '1 week':'Days 1–2 · Research employers and shortlist roles.\nDays 3–4 · Tailor your résumé and get feedback.\nDay 5 · Practice your pitch and two STAR stories.\nDay 6 · Check logistics and materials.\nDay 7 · Visit booths and record contacts. Follow up afterward.'
  };
  const exercises = {
    'Build a bullet': {
      steps:['What did you personally do? Start with a past-tense verb and include the object, like “Designed a bracket”.','What tool or method did you use? Enter a phrase like “using SolidWorks”.','What was the scope? Try “for a three-person team”, or skip.','What changed or how did you verify it? Use only evidence you have, or skip.'],
      target:'bullets', check:'Read it aloud. Keep one action, a specific method and a defensible result. Trim repeated words.'
    },
    'Behavioral interview': {
      steps:['Tell me about a team challenge. What was happening?','What were you personally responsible for?','What specific action did you take?','What changed, and how do you know?'],
      labels:['Situation','Task','Action','Result'], target:'star-story-builder', check:'Can a listener distinguish your contribution from the team’s work? Try retelling it in under two minutes.'
    },
    'Technical interview': {
      steps:['Walk me through a project. What requirement drove your design?','Which alternatives did you consider and why did you choose this one?','How did you test it against the requirement?','What would you change if you repeated the project?'],
      labels:['Requirement','Trade-off','Verification','Reflection'], target:'technical', check:'Check that your test addresses the original requirement. Include units, assumptions and limitations where relevant.'
    },
    'Recruiter practice': {
      steps:['Imagine I’m a recruiter. Introduce yourself and tell me what role you want.','Which project best shows you could do that work?','What would you like to ask me about the team?'],
      labels:['Introduction','Evidence','Question'], target:'pitch-builder', check:'Time your introduction aloud for 30–60 seconds. End with a question specific to this team.'
    }
  };
  const modes = Object.keys(exercises);
  const menu = ['Build a bullet','Mock interview','Fair prep','Application tracker'];
  const chapters = {
    resume:['Build a bullet','How can I quantify my results?','What if I have no experience?'],
    interviews:['Behavioral interview','Technical interview','Open STAR builder'],
    technical:['Technical interview','Behavioral interview'], elevator:['Recruiter practice','Open pitch builder'],
    careerfair:['Fair prep','Recruiter practice','Application tracker'],
    offer:['Compare offers','How do I request an extension?','How do I negotiate?'],
    portfolio:['Build a bullet','Technical interview','Application tracker'],
    networking:['Recruiter practice','How do I follow up with a professor?'],
    opps:['Application tracker','How do I find internships?'],
    nointernship:['Build a bullet','What if I do not have an internship?'],
    linkedin:['How do I improve my LinkedIn profile?','Build a bullet'],
    infosessions:['Recruiter practice','What should I ask at an info session?'],
    dress:['What should I wear to a career fair?','What should I wear to an interview?'],
    templates:['Open thank you template','Application tracker'], paths:['Fair prep','Build a bullet','Mock interview']
  };
  let session;
  function reply(text, suggestions = [], targets = [], link) {
    return {text, suggestions, sources:targets.map(id=>({id,title:titles[id]})),link};
  }
  function prompt() {
    const {steps} = exercises[session.mode];
    return reply(session.mode+' · '+(session.answers.length+1)+' of '+steps.length+'\n'+steps[session.answers.length],
      ['Skip','Stop practice']);
  }
  function answer(input) {
    const q = input.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[?!.,]+$/,'');
    if (session) {
      if (/^(stop( practice)?|cancel|exit|quit)$/.test(q)) {
        session = null;
        return reply('Practice ended. You can start again anytime.',menu);
      }
      const {mode,answers} = session;
      const {steps,labels,target,check} = exercises[mode];
      answers.push(q==='skip'?'':input);
      if (answers.length < steps.length) return prompt();
      session = null;
      const missing = steps.filter((_,i)=>!answers[i]);
      const draft = labels ? labels.map((label,i)=>label+' · '+(answers[i]||'—')).join('\n')
        : answers.slice(0,3).filter(Boolean).join(' ')+(answers[3]?' — '+answers[3]:'');
      const review = missing.length ? 'Try this gap next time. '+missing[0] : check;
      return reply('Your draft\n'+(draft||'No answers entered.')+'\n\nSelf-check\n'+review,
        [mode,'Practice menu'],[target]);
    }
    if (q==='browse topics') return reply('Choose a topic to explore.', ['Build a bullet','Mock interview','Fair prep','Compare offers','Application tracker']);
    if (/^practice menu$/.test(q)) return reply('Choose a task.',menu);
    if (/\b(join|membership)\b.*asme|asme membership/.test(q)) return reply('Start with the chapter’s joining steps.',[],[],'join');
    if (/\basme\b.*\b(events?|meeting|calendar)|next (chapter )?meeting/.test(q)) return reply('The calendar may be incomplete. Check chapter announcements too.',[],[],'events');
    if (/\b(member|membership|asme) points\b/.test(q)) return reply('Check point values and standings on the chapter site.',[],[],'points');
    if (/application tracker/.test(q)) return reply('Save a copy and add the role, deadline and next step.',[],[],'tracker');
    if (/\bstar\b.*builder|story bank/.test(q)) return reply('Record a story or practice it here.',['Behavioral interview'],['star-story-builder']);
    if (/pitch builder/.test(q)) return reply('Build your introduction.',['Recruiter practice'],['pitch-builder']);
    if (/bullet builder/.test(q)) return reply('Draft one contribution at a time.',['Build a bullet'],['bullets']);
    if (/compare (my |two )?offers|offer comparison/.test(q)) return reply('Compare your priorities side by side.',[],['offer-compare']);
    if (/thank[- ]you.*(template|interview)/.test(q)) return reply('Personalize the note with one detail from your conversation.',[],['post-interview-thank-you']);
    const time = q.match(/\b(5|10|30|60)\s*[- ]?min(?:ute)?s?\b/) || [];
    const duration = time[1] === '60' || /\b(1|an|one) hour\b/.test(q) ? '1 hour' :
      /\b(1|a|one) week\b/.test(q) ? '1 week' : time[1] && time[1]+' minutes';
    if (duration && (/fair|prep/.test(q) || q===duration)) return reply('Fair prep · '+duration+'\n'+plans[duration],
      ['Recruiter practice','Fair prep'],[duration==='30 minutes'?'fair-quick-plan':'pitch-builder','start']);
    if (/^fair prep$|prepare for a career fair|career fair.*tomorrow/.test(q)) return reply('Pick a target employer and practice your pitch. How much time do you have?',Object.keys(plans),['start']);
    let mode = modes.find(name=>name.toLowerCase()===q);
    if (/practice.*(pitch|recruiter)|pitch practice/.test(q)) mode='Recruiter practice';
    if (/(help me|coach me|let.s|write|draft|build).*bullet/.test(q) && !/^how/.test(q)) mode='Build a bullet';
    if (/practice.*star|star practice|build.*star story|practice question/.test(q)) mode='Behavioral interview';
    if (/technical.*(practice|mock)|practice.*technical/.test(q)) mode='Technical interview';
    if (mode) { session={mode,answers:[]}; return prompt(); }
    if (/mock interview|interview practice|practice.*interview/.test(q)) return reply('Choose a practice conversation. You can skip any step.',modes.slice(1));
  }
  return {answer,links,menu,chapters,active:()=>!!session,reset:()=>{session=null;}};
};
