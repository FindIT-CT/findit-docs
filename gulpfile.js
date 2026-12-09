'use strict';

const gulp = require('gulp');
const connect = require('gulp-connect');
const { exec } = require('child_process');

const buildDir = 'build/site';
const antoraConfig = 'antora-playbook.yml';

// Task to build Antora documentation
gulp.task('build', (done) => {
  exec(`antora ${antoraConfig}`, (err, stdout, stderr) => {
    console.log(stdout);
    console.error(stderr);
    done(err);
  });
});

// Task to serve files with live reload
gulp.task('serve', (done) => {
  connect.server({
    root: buildDir,
    livereload: true,
    port: 8084
  });
  done();
});

// Watch for changes and rebuild the local development site
gulp.task('watch', (done) => {
  gulp.watch(['**/*.adoc', 'antora-playbook.yml'], gulp.series('build'));
  done();
});

gulp.task('preview', gulp.series('build', gulp.parallel('serve', 'watch')));
