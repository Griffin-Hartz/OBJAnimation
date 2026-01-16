import { mat4, vec4 } from 'gl-matrix';

// Helper class for augmenting gl-matrix's missing functionality.
export default class Matrix {
  private matrix: mat4;

  private constructor(matrix: mat4) {
    this.matrix = matrix;
  }

  static fromMat4(matrix: mat4): Matrix {
    return new Matrix(matrix);
  }

  multiplyVector(vec: vec4): vec4 {
    const mulRow = (i: number): number =>
      this.matrix[0 + i] * vec[0] +
      this.matrix[4 + i] * vec[1] +
      this.matrix[8 + i] * vec[2] +
      this.matrix[12 + i] * vec[3];
    return vec4.fromValues(mulRow(0), mulRow(1), mulRow(2), mulRow(3));
  }
}
