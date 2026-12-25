import * as Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    this.scene.launch('RideBackground');
    this.scene.launch('Ride');
    this.scene.launch('RideHud');
    this.scene.stop();
  }
}
