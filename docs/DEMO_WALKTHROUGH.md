# Demo walkthrough

About ten minutes. Start with `npm run demo:reset`, then `npm run demo`, and open <http://localhost:3000>. The sign-in page lists the logins; click one to fill the form.

Say this first: all names, questions and marks are made up. The questions still need checking by an experienced teacher.

## 1. A question is checked before it is used

1. Sign in as **Demo Reviewer**. Today shows one question waiting for review.
2. Open it, compare the question with its answer, and select **Approve**.
3. Sign out.

## 2. A blueprint becomes a paper

1. Sign in as **Demo Teacher** and select **Create test**.
2. Choose the template **Chapter test, 40 marks**. It fills in 10 questions of 1 mark, 5 of 2 and 4 of 5.
3. Change **Total marks** to 50. The page explains the mismatch and will not continue. Change it back to 40.
4. Type a title and select **Create test**. All 19 slots are filled.
5. Select a question. Replace it with another that fits, or tick **Show ... outside the blueprint** to see that a reason is needed.
6. Select **Review and approve**, then open **Question paper PDF** and **Answer key PDF**.

To see a shortage handled honestly, open **Class 9 Maths: Chapter Test 2** from Tests. The bank is one question short, so the slot stays empty and the paper cannot be approved.

## 3. Marks and topics

1. Open **Results**, then **Class 9 Maths: Chapter Test 1**.
2. MSC-06 was absent. MSC-07 has three blank marks. Neither is counted as zero, and **Verify marks** stays off.
3. Fill the three blanks, save, and verify. The marks are now locked. **Reopen marks** asks for a reason.
4. Open **Topics**. Triangles is below the 60% line, so it is suggested for practice.

## 4. A revision worksheet

1. Select **Create worksheet**. The class and topic are already chosen.
2. Tick a few questions and save the draft.
3. Read the worksheet and the answer sheet, approve, and open both PDFs.

## 5. Each person sees only their own work

1. Sign in as **Second Teacher**. Class 9 A and its marks are not there.
2. Sign in as **Demo Reviewer**. Results and Revision are not there.
3. Sign in as `owner@banyan.example`. This is another institute with none of the above.
4. Sign in as **Demo Owner** and open **Settings** to see roles, export, deletion and the activity log.
