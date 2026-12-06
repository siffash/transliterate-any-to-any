export const latnItRules = `
::Null;

[:Lu:] { Ŋ [hH] } [EIÏYeiïy] > NG;
ŊH } [EIÏY] > NG;
Ŋ [hH] } [EIÏYeiïy] > Ng;
ŋ [hH] } [EIÏYeiïy] > ng;
[:Lu:] { Ŋ > NG;
Ŋ } ['’‘\`´ʼ-] [:Lu:] [:Lu:] > NG;
Ŋ } [:Lu:] > NG;
Ŋ > Ng;
ŋ > ng;

[:Lu:] { [CẐ] > TS;
[CẐ] } ['’‘\`´ʼ-] [:Lu:] [:Lu:] > TS;
[CẐ] } [:Lu:] > TS;
[CẐ] > Ts;
[cẑ] > ts;

[Šš] { [Šš] > ;
Č } [Čč] > C;
č } [Čč] > c;
Ǯ } [Ǯǯ] > G;
ǯ } [Ǯǯ] > g;
Ć } [Ćć] > C;
ć } [Ćć] > c;
Đ } [Đđ] > G;
đ } [Đđ] > g;

[:Lu:] { Ḫ } [EIÏYeiïy] > CH;
Ḫ } [EIYÏ] > CH;
Ḫ } [eiïy] > Ch;
ḫ } [EIÏYeiïy] > ch;

Ḫ > C;
ḫ > c;

[:Lu:] { Ɣ } [EIÏYeiïy] > GH;
Ɣ } [EIYÏ] > GH;
Ɣ } [eiïy] > Gh;
ɣ } [EIÏYeiïy] > gh;

Ɣ > G;
ɣ > g;

IJ > EI;
iJ > eI;
Ij > Ei;
ij > ei;

[čćšžđČĆŠŽĐǯǮ] { [hH] } [EIÏYeiïy] > ;

::Null;

[ǮĐ] } [EIÏYeiïy] > G;
[ǯđ] } [EIÏYeiïy] > g;

[:Lu:] { [ǮĐ] > GI;
[ǮĐ] } ['’‘\`´ʼ-] [:Lu:] [:Lu:] > GI;
[ǮĐ] } [:Lu:] > GI;
[ǮĐ] > Gi;
[ǯđ] > gi;

[ČĆ] } [EIÏYeiïy] > C;
[čć] } [EIÏYeiïy] > c;

[:Lu:] { [ČĆ] > CI;
[ČĆ] } ['’‘\`´ʼ-] [:Lu:] [:Lu:] > CI;
[ČĆ] } [:Lu:] > CI;
[ČĆ] > Ci;
[čć] > ci;

Š } [EIÏY] > SC;
Š } [eiïy] > Sc;
š } [EIÏY] > sC;
š } [eiïy] > sc;

[:Lu:] { Š > SCI;
Š } ['’‘\`´ʼ-] [:Lu:] [:Lu:] > SCI;
Š } [:Lu:] > SCI;
Š > Sci;
š > sci;

Ľ } [IÏY] > GL;
Ľ } [iïy] > Gl;
ľ } [IÏY] > gL;
ľ } [iïy] > gl;

Ľ } [^[:L:][:M:]] > L;
ľ } [^[:L:][:M:]] > l;
Ľ } [bcdfghjklmnpqrstvwxzçčćđšžțșłBCDFGHJKLMNPQRSTVWXZÇČĆĐŠŽȚȘŁǯǮþÞ] > L;
ľ } [bcdfghjklmnpqrstvwxzçčćđšžțșłBCDFGHJKLMNPQRSTVWXZÇČĆĐŠŽȚȘŁǯǮþÞ] > l;
[:Lu:] { Ľ > GLI;
Ľ } ['’‘\`´ʼ-] [:Lu:] [:Lu:] > GLI;
Ľ } [:Lu:] > GLI;
Ľ > Gli;
ľ > gli;

[KQX] } [EIÏY] > CH;
[KQX] } [eiïy] > Ch;
[kqx] } [EIÏY] > cH;
[kqx] } [eiïy] > ch;

[KQX] > C;
[kqx] > c;

[nN] { G [hH] } [EIÏY] > GH;
[nN] { G [hH] } [eiïy] > Gh;
[nN] { g [hH] } [EIÏY] > gH;
[nN] { g [hH] } [eiïy] > gh;
G } [EIÏY] > GH;
G } [eiïy] > Gh;
g } [EIÏY] > gH;
g } [eiïy] > gh;

Ń } [^[:L:][:M:]] > N;
ń } [^[:L:][:M:]] > n;
Ń } [bcdfghjklmnpqrstvwxzçčćđšžțșłBCDFGHJKLMNPQRSTVWXZÇČĆĐŠŽȚȘŁǯǮþÞ] > N;
ń } [bcdfghjklmnpqrstvwxzçčćđšžțșłBCDFGHJKLMNPQRSTVWXZÇČĆĐŠŽȚȘŁǯǮþÞ] > n;
[:Lu:] { Ń > GN;
Ń } ['’‘\`´ʼ-] [:Lu:] [:Lu:] > GN;
Ń } [:Lu:] > GN;
Ń > Gn;
ń > gn;

Ž > J;
ž > j;

W > V;
w > v;

Þ > T;
þ > t;

T [sS] > Z;
t [sS] > z;

[AEIOUYÀÈÉÌÒÙÏaeiouyàèéìòùï] { Z } [AEIOUYÀÈÉÌÒÙÏaeiouyàèéìòùï] > S;
[AEIOUYÀÈÉÌÒÙÏaeiouyàèéìòùï] { z } [AEIOUYÀÈÉÌÒÙÏaeiouyàèéìòùï] > s;

[cCgG] { h } [EIÏYeiïy] > h;
[cCgG] { H } [EIÏYeiïy] > H;
[^[:L:][:M:]] { H ’ ([:L:]) >| &Any-Upper($1);
[^[:L:][:M:]] { [hH] ’ > ;
[^[:L:][:M:]] { h } [^[:L:][:M:]] > h;
[^[:L:][:M:]] { H } [^[:L:][:M:]] > H;
H ([:L:]) >| &Any-Upper($1);
[hH·] > ;

[cCgG] [iIïÏ] { Y } [AEOUÄÖÜaeouäöü] > I;
[cCgG] [iIïÏ] { y } [AEOUÄÖÜaeouäöü] > i;
[iI] { [yY] > ;
Y [iï] > I;
[yY] } [iIïÏ] > ;

[YÏ] > I;
[yï] > i;
Ä > A;
ä > a;
Ö > O;
ö > o;
[ÜŸ] > U;
[üÿ] > u;

[^[:L:][:M:]] { \\' > ;
\\' } [^[:L:][:M:]] > ;

::Null;

[cCgG] { [iI] } [eEèéÈÉ] > ;
[gG] [nN] { [iI] } [aAàáÀÁeEèéÈÉiIìíÌÍoOòóÒÓuUùúÙÚyYïÏÿŸäÄöÖüÜ] > ;
[gG] [lL] { [iI] } [iIìíÌÍyYïÏ] > ;

::Null;

[iI] [iI] { [iI]+ > ;
[uU] [uU] { [uU]+ > ;
`;
