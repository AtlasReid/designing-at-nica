(() => {
  const width = 595.28;
  const height = 841.89;
  const margin = 74;
  const right = width - margin;
  const ink = '#171717';
  const muted = '#595959';
  const rule = '#cecece';
  const permissionLabels = [
    'Use within the organisation',
    'Social media and the project website',
    'Presentations and reports',
    'Transcription',
  ];
  const timeFormat = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  });

  function timestamp(value) {
    if (!value) return 'Not recorded';
    const date = new Date(value);
    return Number.isNaN(date.valueOf()) ? 'Not recorded' : timeFormat.format(date) + ' UTC';
  }

  function createPage(number, description) {
    const texts = [];
    const lines = [];
    const page = { description, texts, lines };
    let y = 102;

    function text(value, x, baseline, size = 12, bold = false, tone = ink) {
      texts.push({ value, x, y: baseline, size, bold, tone });
    }

    function line(x1, x2, position, strokeWidth = 0.6, tone = rule) {
      lines.push({ x1, x2, y: position, width: strokeWidth, tone });
    }

    function heading(value, size = 14) {
      text(value, margin, y, size, true);
      y += size + 14;
    }

    function paragraph(rows) {
      for (const row of rows) {
        text(row, margin, y);
        y += 18;
      }
      y += 12;
    }

    line(26, width - 26, 68, 1, ink);
    line(margin, right, 779);
    text('Portfolio sample', margin, 796, 9, false, muted);
    text(number + ' / 3', right - 19, 796, 9, false, muted);
    return { page, heading, paragraph, text, line };
  }

  function getConsentReceiptPages({ participantId, submittedAt, choices }) {
    const first = createPage(1, 'Workshop introduction, purpose and consent');
    first.heading('Community Design Workshop', 19);
    first.paragraph([
      'Thank you for taking part in this fictional workshop. This record sets out what',
      'participation involves and records the choices made on the consent form.',
      'Please speak to a facilitator if you have a question about the session.',
    ]);
    first.heading('Purpose of the Workshop');
    first.paragraph([
      'The workshop explores how everyday spaces, objects and services can better',
      'meet different needs. Participants are invited to discuss examples, try simple',
      'design activities and share their views with the workshop team.',
    ]);
    first.paragraph([
      'The team uses the feedback to understand what participants value, where',
      'there are barriers and how future designs could be improved.',
    ]);
    first.heading('Consent');
    first.paragraph([
      'Participation is voluntary. Participants can skip an activity, take a break',
      'or leave the workshop at any time. A facilitator can explain the options',
      'and help if a participant changes their mind.',
    ]);
    first.paragraph([
      'The team asks separately about how recorded contributions may be used.',
      'Each permission applies only to the use described in the form. Participants',
      'can ask the team to withdraw permission for a particular use.',
    ]);
    first.paragraph([
      'The final page records the participant reference, submission time and',
      'individual permission choices.',
    ]);

    const second = createPage(2, 'Workshop location and privacy information');
    second.heading('Location');
    second.paragraph([
      'The example session takes place in a community workshop room. The',
      'facilitators explain how to find the room and what to expect on arrival.',
    ]);
    second.paragraph([
      'Participants can ask a facilitator for help reading the information or',
      'completing the consent form.',
    ]);
    second.heading('Privacy');
    second.paragraph([
      'The consent record uses a participant reference. Workshop recordings and',
      'notes are kept separately from this consent record.',
    ]);
    second.paragraph([
      'Only authorised members of the example workshop team can access the',
      'materials they need. The team refers to the permission choices before',
      'using or sharing a recording or transcript.',
    ]);
    second.paragraph([
      'If a permission is withdrawn, the team identifies the relevant contribution',
      'and stops using it for that purpose. The participant can refer to their',
      'record when discussing a change with the facilitators.',
    ]);

    const third = createPage(3, 'How recordings may be used, workshop privacy and timestamped consent record');
    third.heading('How recordings may be used');
    third.paragraph([
      'Recorded contributions may be used only for the purposes selected below.',
      'Internal use, social media, presentations and transcription each have',
      'their own permission.',
    ]);
    third.heading('Keeping workshop information private');
    third.paragraph([
      'The discussion may include materials shared in confidence. Participants',
      'are asked to respect the privacy of others and keep the details of their',
      'contributions confidential.',
    ]);

    third.text('Consent Record', margin, 322, 15, true);
    third.line(margin, right, 334, 0.75, ink);

    const reference = /^Participant [0-9]{3,6}$/.test(participantId) ? participantId : 'Participant 001';
    third.text('Participant ID', margin, 359, 11, true);
    third.text(reference, 215, 359, 11);
    third.text('Signature', margin, 397, 11, true);
    third.line(215, 395, 401, 0.65, muted);
    third.page.signature = {
      tone: ink,
      weight: 1.45,
      strokes: window.consentSampleSignature.map((stroke) => stroke.map(({ x, y }) => ({
        x: 208 + x * 198,
        y: 360 + y * 48,
      }))),
    };
    third.text('Fictional signature', 407, 397, 9, false, muted);
    third.text('Submitted', margin, 427, 11, true);
    third.text(timestamp(submittedAt), 215, 427, 11);
    third.line(margin, right, 439);

    third.text('Recording permissions', margin, 456, 13, true);
    third.text('Permission', margin, 484, 10, true);
    third.text('Status', 283, 484, 10, true);
    third.text('Recorded at (UTC)', 353, 484, 10, true);
    third.line(margin, right, 492, 0.7, ink);

    permissionLabels.forEach((label, index) => {
      const choice = choices.find((entry) => entry.label === label);
      const allowed = choice?.decision === 'allowed';
      const y = 514 + index * 30;
      third.text(label, margin, y, 10);
      third.text(allowed ? 'Given' : 'Not given', 283, y, 10);
      third.text(timestamp(allowed ? choice.recordedAt : submittedAt), 353, y, 9.7);
      third.line(margin, right, y + 10);
    });

    third.text('Permissions left unchecked are recorded as not given at submission.', margin, 644, 10, false, muted);
    third.text('All times are in Coordinated Universal Time (UTC).', margin, 662, 10, false, muted);

    const artwork = window.consentReceiptLogo;
    const logoWidth = 183;
    return {
      width,
      height,
      pages: [first.page, second.page, third.page],
      logo: { x: 26, y: 34, width: logoWidth, height: logoWidth * (artwork?.height / artwork?.width || 0.1) },
    };
  }

  function pdfText(value) {
    return String(value).normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[\u2010-\u2015]/g, '-').replace(/[\u2018\u2019]/g, "'")
      .replace(/[^\x20-\x7e]/g, '?').replace(/[\\()]/g, '\\$&');
  }

  function pdfColour(hex) {
    return hex.slice(1).match(/../g).map((value) => (parseInt(value, 16) / 255).toFixed(4)).join(' ');
  }

  function paintPage({ texts, lines, signature }, logo) {
    const logoY = height - logo.y - logo.height;
    const marks = [`q ${logo.width} 0 0 ${logo.height} ${logo.x} ${logoY} cm /Logos Do Q`];
    for (const { x1, x2, y, width: weight, tone } of lines) {
      const baseline = height - y;
      marks.push(`${pdfColour(tone)} RG ${weight} w ${x1} ${baseline} m ${x2} ${baseline} l S`);
    }
    for (const { value, x, y, size, bold, tone } of texts) {
      const font = bold ? 'Bold' : 'Body';
      marks.push(`${pdfColour(tone)} rg BT /${font} ${size} Tf 1 0 0 1 ${x} ${height - y} Tm (${pdfText(value)}) Tj ET`);
    }
    if (signature) {
      marks.push(`${pdfColour(signature.tone)} RG ${signature.weight} w 1 J 1 j`);
      const point = ({ x, y }) => `${x.toFixed(2)} ${(height - y).toFixed(2)}`;
      for (const [first, ...rest] of signature.strokes) {
        marks.push(`${point(first)} m ${rest.map((next) => `${point(next)} l`).join(' ')} S`);
      }
    }
    return marks.join('\n') + '\n';
  }

  function pdfStream(dictionary, content) {
    return [`<< ${dictionary} /Length ${content.length} >>\nstream\n`, content, '\nendstream'];
  }

  function writePdf(objects) {
    // Syntax is ASCII, with one binary JPEG stream. Both lengths equal byte counts.
    const parts = ['%PDF-1.4\n', new Uint8Array([37, 226, 227, 207, 211, 10])];
    let length = parts[0].length + parts[1].length;
    const offsets = ['0000000000 65535 f \n'];
    function append(...chunks) {
      for (const chunk of chunks) {
        parts.push(chunk);
        length += chunk.length;
      }
    }

    for (const [index, object] of objects.entries()) {
      offsets.push(`${String(length).padStart(10, '0')} 00000 n \n`);
      append(`${index + 1} 0 obj\n`, ...[].concat(object), '\nendobj\n');
    }
    const xref = length;
    append(`xref\n0 ${offsets.length}\n${offsets.join('')}trailer\n`,
      `<< /Size ${offsets.length} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    return new Blob(parts, { type: 'application/pdf' });
  }

  function createConsentReceipt(record) {
    const artwork = window.consentReceiptLogo;
    const { pages, logo } = getConsentReceiptPages(record);
    const image = Uint8Array.from(atob(artwork.data), (character) => character.charCodeAt(0));
    const firstPageObject = 7;
    const pageIds = pages.map((_, index) => firstPageObject + index * 2);
    const objects = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      `<< /Type /Pages /Count ${pages.length} /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] >>`,
      '<< /Title (Community Design Workshop - Voice Consent Record) >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
      pdfStream(`/Type /XObject /Subtype /Image /Width ${artwork.width} /Height ${artwork.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`, image),
    ];

    for (const [index, page] of pages.entries()) {
      const contentObject = pageIds[index] + 1;
      objects.push(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /Font << /Body 4 0 R /Bold 5 0 R >> /XObject << /Logos 6 0 R >> >> /Contents ${contentObject} 0 R >>`,
        pdfStream('', paintPage(page, logo)),
      );
    }
    return writePdf(objects);
  }

  window.getConsentReceiptPages = getConsentReceiptPages;
  window.createConsentReceipt = createConsentReceipt;
})();
