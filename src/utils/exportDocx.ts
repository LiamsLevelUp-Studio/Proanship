import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';
import {
  ContractMetadata,
  ContractRule,
  FAIR_JUSTICE_PRINCIPLES,
  ORGANIZATION_ACCOUNTABILITY,
  PLEDGE_TEXT,
  PREAMBLE_PARAGRAPHS,
} from '../data/contractData';
import { createRoundLogoPng } from './roundLogo';

const CRIMSON = '7F1D1D';
const INK = '1C1917';
const MUTED = '57534E';
const BORDER_SUBTLE = 'D6D3CD';
const WARM_TINT = 'FAF6F0';
const HEADER_TINT = 'F3EFE6';

const FONT_HEADING = 'Georgia';
const FONT_BODY = 'Calibri';

export async function generateContractDocx(
  metadata: ContractMetadata,
  rules: ContractRule[]
): Promise<Blob> {
  const roundLogo = await createRoundLogoPng(512);

  const metaParts: string[] = [
    `${metadata.voyageYears}-Year Voyage Charter`,
    metadata.effectiveDate || 'Launch Year 001',
  ];
  if (metadata.classTitle.trim()) {
    metaParts.push(metadata.classTitle.trim());
  }
  if (metadata.authorName.trim()) {
    metaParts.push(`By ${metadata.authorName.trim()}`);
  }

  // Full-Page Proportioned Masthead: Round Logo on left, Formal Title & Metadata on right
  const mastheadTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      bottom: { style: BorderStyle.SINGLE, size: 12, color: CRIMSON },
    },
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: 17, type: WidthType.PERCENTAGE },
            verticalAlign: VerticalAlign.CENTER,
            margins: { top: 0, bottom: 110, left: 0, right: 120 },
            borders: {
              top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
              left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
              right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
              bottom: { style: BorderStyle.SINGLE, size: 12, color: CRIMSON },
            },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0 },
                children: [
                  new ImageRun({
                    data: roundLogo.buffer,
                    transformation: {
                      width: 88,
                      height: 88,
                    },
                    type: 'png',
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 83, type: WidthType.PERCENTAGE },
            verticalAlign: VerticalAlign.CENTER,
            margins: { top: 0, bottom: 110, left: 40, right: 0 },
            borders: {
              top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
              left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
              right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
              bottom: { style: BorderStyle.SINGLE, size: 12, color: CRIMSON },
            },
            children: [
              new Paragraph({
                spacing: { after: 35 },
                children: [
                  new TextRun({
                    text: metaParts.join('  ·  ').toUpperCase(),
                    font: FONT_BODY,
                    size: 16,
                    bold: true,
                    color: MUTED,
                  }),
                ],
              }),
              new Paragraph({
                spacing: { after: 35 },
                children: [
                  new TextRun({
                    text: `${metadata.shipName} CITIZEN SOCIAL CONTRACT`,
                    font: FONT_HEADING,
                    size: 34,
                    bold: true,
                    color: INK,
                  }),
                ],
              }),
              new Paragraph({
                spacing: { after: 0 },
                children: [
                  new TextRun({
                    text: `Official ${metadata.voyageYears}-Year Interstellar Covenant — "${metadata.motto}"`,
                    font: FONT_HEADING,
                    size: 21,
                    italics: true,
                    color: CRIMSON,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  // 10-Rule & Fair Consequence Table scaled to fill the page comfortably
  const headerCell = (label: string, widthPct: number) =>
    new TableCell({
      width: { size: widthPct, type: WidthType.PERCENTAGE },
      shading: { type: ShadingType.CLEAR, fill: HEADER_TINT },
      margins: { top: 70, bottom: 70, left: 90, right: 90 },
      borders: {
        top: { style: BorderStyle.SINGLE, size: 6, color: BORDER_SUBTLE },
        bottom: { style: BorderStyle.SINGLE, size: 10, color: CRIMSON },
        left: { style: BorderStyle.SINGLE, size: 4, color: BORDER_SUBTLE },
        right: { style: BorderStyle.SINGLE, size: 4, color: BORDER_SUBTLE },
      },
      children: [
        new Paragraph({
          spacing: { after: 0 },
          children: [
            new TextRun({
              text: label,
              font: FONT_BODY,
              size: 18,
              bold: true,
              color: INK,
            }),
          ],
        }),
      ],
    });

  const rulesTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        cantSplit: true,
        children: [
          headerCell('#', 6),
          headerCell('Rule & Standard', 48),
          headerCell('Fair Consequence (1st / Repeat)', 46),
        ],
      }),
      ...rules.map((rule, idx) => {
        const shading =
          idx % 2 === 1
            ? { type: ShadingType.CLEAR, fill: 'FAF9F6' }
            : undefined;
        const cellBorders = {
          top: { style: BorderStyle.SINGLE, size: 4, color: BORDER_SUBTLE },
          bottom: { style: BorderStyle.SINGLE, size: 4, color: BORDER_SUBTLE },
          left: { style: BorderStyle.SINGLE, size: 4, color: BORDER_SUBTLE },
          right: { style: BorderStyle.SINGLE, size: 4, color: BORDER_SUBTLE },
        };

        return new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              shading,
              verticalAlign: VerticalAlign.CENTER,
              margins: { top: 62, bottom: 62, left: 60, right: 60 },
              borders: cellBorders,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 0 },
                  children: [
                    new TextRun({
                      text: String(rule.number),
                      font: FONT_BODY,
                      size: 19,
                      bold: true,
                      color: CRIMSON,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              shading,
              verticalAlign: VerticalAlign.CENTER,
              margins: { top: 62, bottom: 62, left: 90, right: 90 },
              borders: cellBorders,
              children: [
                new Paragraph({
                  spacing: { after: 0, line: 235 },
                  children: [
                    new TextRun({
                      text: `${rule.title}`,
                      font: FONT_BODY,
                      size: 18,
                      bold: true,
                      color: INK,
                    }),
                    ...(rule.organizationApplies
                      ? [
                          new TextRun({
                            text: ' [Org-Bound]',
                            font: FONT_BODY,
                            size: 15,
                            bold: true,
                            color: CRIMSON,
                          }),
                        ]
                      : []),
                    new TextRun({
                      text: `: ${rule.clause}`,
                      font: FONT_BODY,
                      size: 17,
                      color: INK,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              shading,
              verticalAlign: VerticalAlign.CENTER,
              margins: { top: 62, bottom: 62, left: 90, right: 90 },
              borders: cellBorders,
              children: [
                new Paragraph({
                  spacing: { after: 0, line: 235 },
                  children: [
                    new TextRun({
                      text: '1st: ',
                      font: FONT_BODY,
                      size: 17,
                      bold: true,
                      color: CRIMSON,
                    }),
                    new TextRun({
                      text: `${rule.firstOffense} `,
                      font: FONT_BODY,
                      size: 17,
                      color: MUTED,
                    }),
                    new TextRun({
                      text: 'Repeat: ',
                      font: FONT_BODY,
                      size: 17,
                      bold: true,
                      color: INK,
                    }),
                    new TextRun({
                      text: rule.repeatOffense,
                      font: FONT_BODY,
                      size: 17,
                      color: MUTED,
                    }),
                  ],
                }),
              ],
            }),
          ],
        });
      }),
    ],
  });

  // Organization Accountability Box
  const orgBoxTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, fill: WARM_TINT },
            margins: { top: 95, bottom: 95, left: 130, right: 130 },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 8, color: CRIMSON },
              bottom: { style: BorderStyle.SINGLE, size: 8, color: CRIMSON },
              left: { style: BorderStyle.SINGLE, size: 8, color: CRIMSON },
              right: { style: BorderStyle.SINGLE, size: 8, color: CRIMSON },
            },
            children: [
              new Paragraph({
                spacing: { after: 45, line: 235 },
                children: [
                  new TextRun({
                    text: `${ORGANIZATION_ACCOUNTABILITY.title}: `,
                    font: FONT_HEADING,
                    size: 19,
                    bold: true,
                    color: CRIMSON,
                  }),
                  new TextRun({
                    text: ORGANIZATION_ACCOUNTABILITY.summary,
                    font: FONT_BODY,
                    size: 17,
                    color: INK,
                  }),
                ],
              }),
              new Paragraph({
                spacing: { after: 0, line: 235 },
                children: [
                  new TextRun({
                    text: `${ORGANIZATION_ACCOUNTABILITY.firstTierTitle}: `,
                    font: FONT_BODY,
                    size: 17,
                    bold: true,
                    color: INK,
                  }),
                  new TextRun({
                    text: `${ORGANIZATION_ACCOUNTABILITY.firstTierBody}   `,
                    font: FONT_BODY,
                    size: 17,
                    color: MUTED,
                  }),
                  new TextRun({
                    text: `${ORGANIZATION_ACCOUNTABILITY.secondTierTitle}: `,
                    font: FONT_BODY,
                    size: 17,
                    bold: true,
                    color: CRIMSON,
                  }),
                  new TextRun({
                    text: ORGANIZATION_ACCOUNTABILITY.secondTierBody,
                    font: FONT_BODY,
                    size: 17,
                    color: MUTED,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  // Generous 2x2 Signature Grid anchored cleanly at the bottom of the page
  const shouldSyncPassenger = !metadata.keepSignatureBlankInWord;
  const citizenPrinted =
    shouldSyncPassenger && metadata.citizenName.trim()
      ? metadata.citizenName.trim()
      : '___________________________________';
  const rolePrinted =
    shouldSyncPassenger &&
    (metadata.citizenName.trim() || metadata.cabinId.trim())
      ? [
          metadata.citizenRole.trim() || 'Student & Citizen',
          metadata.cabinId.trim() || 'Cabin ___________',
        ].join(' · ')
      : '___________________________________';

  const sigCell = (label: string, value: string) =>
    new TableCell({
      width: { size: 50, type: WidthType.PERCENTAGE },
      margins: { top: 75, bottom: 75, left: 110, right: 110 },
      borders: {
        top: { style: BorderStyle.SINGLE, size: 4, color: BORDER_SUBTLE },
        bottom: { style: BorderStyle.SINGLE, size: 4, color: BORDER_SUBTLE },
        left: { style: BorderStyle.SINGLE, size: 4, color: BORDER_SUBTLE },
        right: { style: BorderStyle.SINGLE, size: 4, color: BORDER_SUBTLE },
      },
      children: [
        new Paragraph({
          spacing: { after: 110 },
          children: [
            new TextRun({
              text: label.toUpperCase(),
              font: FONT_BODY,
              size: 15,
              bold: true,
              color: MUTED,
            }),
          ],
        }),
        new Paragraph({
          spacing: { after: 0 },
          children: [
            new TextRun({
              text: value,
              font: FONT_BODY,
              size: 18,
              color: INK,
            }),
          ],
        }),
      ],
    });

  const signatureTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          sigCell('Citizen Printed Name', citizenPrinted),
          sigCell('Role (Student / Worker) & Cabin ID', rolePrinted),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          sigCell(
            'Citizen Signature & Date',
            '_________________________   Date: _________'
          ),
          sigCell(
            'Ship Authority / Witness Signature',
            metadata.authorName.trim()
              ? `${metadata.authorName.trim()} (Charter Witness)`
              : '_________________________   Date: _________'
          ),
        ],
      }),
    ],
  });

  const doc = new Document({
    creator: metadata.authorName.trim() || 'Proanship Charter Authority',
    title: `${metadata.shipName} 150-Year Citizen Social Contract`,
    description: metadata.projectLabel,
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 680,
              bottom: 640,
              left: 780,
              right: 780,
            },
          },
        },
        children: [
          mastheadTable,

          // Preamble
          new Paragraph({
            spacing: { before: 120, after: 100, line: 242 },
            children: [
              new TextRun({
                text: 'Preamble: ',
                font: FONT_HEADING,
                size: 19,
                bold: true,
                color: CRIMSON,
              }),
              new TextRun({
                text: PREAMBLE_PARAGRAPHS.join(' '),
                font: FONT_BODY,
                size: 19,
                color: INK,
              }),
            ],
          }),

          // Rules Section Title
          new Paragraph({
            spacing: { before: 40, after: 75 },
            children: [
              new TextRun({
                text: 'The Ten Rules of Proanship & Fair Consequences',
                font: FONT_HEADING,
                size: 22,
                bold: true,
                color: CRIMSON,
              }),
            ],
          }),

          rulesTable,

          new Paragraph({
            spacing: { before: 70, after: 70 },
            children: [new TextRun({ text: '', size: 8 })],
          }),
          orgBoxTable,

          // Fair Justice Guarantee
          new Paragraph({
            spacing: { before: 105, after: 80, line: 238 },
            children: [
              new TextRun({
                text: 'Fair Justice Guarantee: ',
                font: FONT_BODY,
                size: 17,
                bold: true,
                color: INK,
              }),
              new TextRun({
                text: FAIR_JUSTICE_PRINCIPLES.join('  ·  '),
                font: FONT_BODY,
                size: 17,
                color: MUTED,
              }),
            ],
          }),

          // Pledge & Signature Block
          new Paragraph({
            spacing: { before: 30, after: 95, line: 238 },
            children: [
              new TextRun({
                text: 'Citizen Covenant: ',
                font: FONT_HEADING,
                size: 19,
                bold: true,
                color: CRIMSON,
              }),
              new TextRun({
                text: `"${PLEDGE_TEXT}"`,
                font: FONT_BODY,
                size: 18,
                italics: true,
                color: INK,
              }),
            ],
          }),

          signatureTable,
        ],
      },
    ],
  });

  return Packer.toBlob(doc);
}
